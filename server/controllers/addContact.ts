import type { RequestHandler } from 'express'
import createError from 'http-errors'
import MasApiClient from '../data/masApiClient'
import { slugify } from '../utils/slugify'
import { deliusDeepLinkUrl } from '../utils/deliusDeepLinkUrl'
import { formattedDate } from '../utils/formattedDate'
import { CreateContactRequest } from '../data/model/contacts'
import ContactService from '../services/contactService'
import config from '../config'
import sendAuditMessage, { AuditAction, SubjectType } from '../middleware/sendAuditMessage'
import { ContactTypeOption, ContactTypeOptions } from '../data/model/contactTypes'
import {
  buildCategoryCheckboxItems,
  buildKeywordSearchResults,
  buildSearchResults,
  normaliseSelectedCategories,
} from '../services/contactCategorySearch'
import { buildAddContactViewModel } from '../services/addContactViewModel'
import { isBlank } from '../utils/isBlank'
import { FeatureFlags } from '../data/model/featureFlags'
import { showOfficer } from '../data/model/contants'
import { resolveBackUrl, withBackUrl } from '../utils/backLink'
import { ContactTypeFullDetail } from '../data/model/contactInfo'

const buildContactTypeLinksJson = (
  crn: string,
  flags: FeatureFlags = {},
  backUrl?: string,
  contactTypes?: ContactTypeFullDetail[],
) => {
  if (flags?.enableCheckOutcomes20261124Squad3 && contactTypes) {
    return JSON.stringify(
      [...new Set(contactTypes.map(t => t.description))].map(description => ({
        text: description,
        href: withBackUrl(`/case/${crn}/contacts/add-${slugify(description)}`, backUrl),
      })),
    )
  }
  return JSON.stringify(
    [...new Set(ContactTypeOptions(flags).map(t => t.description))].map(description => ({
      text: description,
      href: withBackUrl(`/case/${crn}/contacts/add-${slugify(description)}`, backUrl),
    })),
  )
}

const isContactTypeValid = (slug: string, flags: FeatureFlags = {}, contactTypes?: ContactTypeFullDetail[]) => {
  if (flags?.enableCheckOutcomes20261124Squad3 && contactTypes) {
    return contactTypes.some(c => slugify(c.description) === slug)
  }
  return ContactTypeOptions(flags).some(c => slugify(c.description) === slug)
}

export const getStringValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : ''
  }

  return typeof value === 'string' ? value : ''
}

const buildFrequentlyUsedContacts = (contactTypes: any[], crn: string, backUrl?: string) =>
  contactTypes
    .slice()
    .sort((first: any, second: any) => first.description.localeCompare(second.description))
    .map((contact: any) => ({
      text: contact.description,
      href: withBackUrl(`/case/${crn}/contacts/add-${slugify(contact.description)}`, backUrl),
    }))

const addContactController = {
  getFrequentlyUsedContact: (): RequestHandler => {
    return async (req, res, next) => {
      const { crn } = req.params as Record<string, string>
      const backUrl = req.originalUrl

      await sendAuditMessage(res, AuditAction.VIEW_ADD_FREQUENTLY_USED_CONTACT, crn as string, SubjectType.CRN)

      let frequentlyUsedContacts
      if (res.locals.flags?.enableCheckOutcomes20261124Squad3 && res.locals.frequentContactTypes) {
        const { frequentContactTypes } = res.locals
        frequentlyUsedContacts = buildFrequentlyUsedContacts(frequentContactTypes, crn, backUrl)
      } else {
        const contactTypes = Array.isArray(res.locals.contactTypes) ? res.locals.contactTypes : []
        frequentlyUsedContacts = buildFrequentlyUsedContacts(contactTypes, crn, backUrl)
      }

      if (req.query?.contactType === 'APPOINTMENT') {
        const uuid = crypto.randomUUID()
        return res.redirect(`${config.manageProbationUrl}/case/${crn}/arrange-appointment/${uuid}/sentence`)
      }
      return res.render('pages/contacts/add-frequently-used-contact', {
        crn,
        frequentlyUsedContacts,
        categoryCheckboxItems: buildCategoryCheckboxItems([], res.locals.flags, res.locals.contactTypes),
        selectedCategories: [],
        searchResults: null,
        searchByCategoryTabActive: false,
        contactTypeLinksJson: buildContactTypeLinksJson(crn, res.locals.flags, backUrl, res.locals.contactTypes),
        lastCategories: '',
        csrfToken: res.locals.csrfToken,
        contactLogUrl: `${config.manageProbationUrl}/case/${crn}/activity-log`,
        ndeliusDeepLinkUrl: deliusDeepLinkUrl('ContactList', crn),
      })
    }
  },
  getSearchByCategory: (): RequestHandler => {
    return async (req, res, next) => {
      const { crn } = req.params as Record<string, string>
      const backUrl = req.originalUrl
      const selectedCategories = normaliseSelectedCategories(req.query?.categories as string | string[])
      const lastCategories = normaliseSelectedCategories(
        typeof req.query?.lastCategories === 'string' && req.query.lastCategories.length
          ? req.query.lastCategories
              .split(',')
              .map((value: string) => value.trim())
              .filter(Boolean)
          : [],
      )
      const action = req.query?.action

      let frequentlyUsedContacts
      if (res.locals.flags?.enableCheckOutcomes20261124Squad3 && res.locals.frequentContactTypes) {
        const { frequentContactTypes } = res.locals
        frequentlyUsedContacts = buildFrequentlyUsedContacts(frequentContactTypes, crn, backUrl)
      } else {
        const contactTypes = Array.isArray(res.locals.contactTypes) ? res.locals.contactTypes : []
        frequentlyUsedContacts = buildFrequentlyUsedContacts(contactTypes, crn, backUrl)
      }

      const baseLocals = {
        crn,
        frequentlyUsedContacts,
        categoryCheckboxItems: buildCategoryCheckboxItems([], res.locals.flags, res.locals.contactTypes),
        searchResults: null as ReturnType<typeof buildSearchResults> | null,
        searchByCategoryTabActive: true,
        lastCategories: '',
        csrfToken: res.locals.csrfToken,
        contactLogUrl: `${config.manageProbationUrl}/case/${crn}/activity-log`,
        ndeliusDeepLinkUrl: deliusDeepLinkUrl('ContactList', crn),
      }

      if (!action || action === 'clear') {
        return res.render('pages/contacts/add-frequently-used-contact', {
          ...baseLocals,
          clearedAnnouncement: action === 'clear',
        })
      }

      if (!selectedCategories.length) {
        return res.render('pages/contacts/add-frequently-used-contact', {
          ...baseLocals,
          errorMessages: { categories: 'Select a category' },
          lastCategories: lastCategories.join(','),
        })
      }

      const searchResults = buildSearchResults(
        selectedCategories,
        crn,
        res.locals.flags,
        backUrl,
        res.locals.contactTypes,
      )

      return res.render('pages/contacts/add-frequently-used-contact', {
        crn,
        frequentlyUsedContacts,
        categoryCheckboxItems: buildCategoryCheckboxItems(
          selectedCategories,
          res.locals.flags,
          res.locals.contactTypes,
        ),
        searchResults,
        searchByCategoryTabActive: true,
        lastCategories: selectedCategories.join(','),
        csrfToken: res.locals.csrfToken,
        contactLogUrl: `${config.manageProbationUrl}/case/${crn}/activity-log`,
        ndeliusDeepLinkUrl: deliusDeepLinkUrl('ContactList', crn),
      })
    }
  },
  getSearchByKeyword: (): RequestHandler => {
    return async (req, res, next) => {
      const { crn } = req.params as Record<string, string>
      const backUrl = req.originalUrl
      const keyword = typeof req.query?.keyword === 'string' ? req.query.keyword.trim() : ''
      const action = req.query?.action

      let frequentlyUsedContacts
      if (res.locals.flags?.enableCheckOutcomes20261124Squad3 && res.locals.frequentContactTypes) {
        const { frequentContactTypes } = res.locals
        frequentlyUsedContacts = buildFrequentlyUsedContacts(frequentContactTypes, crn, backUrl)
      } else {
        const contactTypes = Array.isArray(res.locals.contactTypes) ? res.locals.contactTypes : []
        frequentlyUsedContacts = buildFrequentlyUsedContacts(contactTypes, crn, backUrl)
      }

      const baseLocals = {
        crn,
        frequentlyUsedContacts,
        categoryCheckboxItems: buildCategoryCheckboxItems([], res.locals.flags, res.locals.contactTypes),
        searchByCategoryTabActive: false,
        searchByKeywordTabActive: true,
        keywordSearch: keyword,
        keywordSearchResults: null as ReturnType<typeof buildKeywordSearchResults> | null,
        contactTypeLinksJson: buildContactTypeLinksJson(crn, res.locals.flags, backUrl, res.locals.contactTypes),
        lastCategories: '',
        csrfToken: res.locals.csrfToken,
        contactLogUrl: `${config.manageProbationUrl}/case/${crn}/activity-log`,
        ndeliusDeepLinkUrl: deliusDeepLinkUrl('ContactList', crn),
      }

      if (!action) {
        return res.render('pages/contacts/add-frequently-used-contact', baseLocals)
      }

      if (isBlank(keyword)) {
        return res.render('pages/contacts/add-frequently-used-contact', {
          ...baseLocals,
          errorMessages: { keyword: 'Enter a keyword or phrase' },
        })
      }

      if (/[^a-zA-Z0-9\-–+ ]/.test(keyword)) {
        return res.render('pages/contacts/add-frequently-used-contact', {
          ...baseLocals,
          errorMessages: { keyword: 'You can only search using letters, numbers, hyphens or dashes' },
        })
      }

      return res.render('pages/contacts/add-frequently-used-contact', {
        ...baseLocals,
        keywordSearchResults: buildKeywordSearchResults(
          keyword,
          crn,
          res.locals.flags,
          backUrl,
          res.locals.contactTypes,
        ),
      })
    }
  },
  getAddContactType: (masApiClient: MasApiClient): RequestHandler => {
    return async (req, res, next) => {
      const crn = getStringValue(req.params?.crn)
      const contactType = getStringValue(req.params?.contactType)

      if (!isContactTypeValid(contactType, res.locals.flags, res.locals.contactTypes)) {
        return next(createError(404, 'Not found'))
      }

      await sendAuditMessage(res, AuditAction.VIEW_ADD_CONTACT, crn, SubjectType.CRN)
      const { username } = res.locals.user
      const overview = await masApiClient.getOverview(crn, username)
      const hasVisorRegistration = overview?.registrations?.some(r => r.toLowerCase() === 'visor') ?? false
      const isVisor: string | undefined = hasVisorRegistration ? 'SHOW_VISOR' : undefined
      const showResponsibleOfficer: string | undefined = !res.locals.isResponsibleOfficer ? showOfficer : undefined
      const headerName = res.locals.headerPersonName
      const personName = `${headerName?.forename || ''} ${headerName?.surname || ''}`.trim()

      const viewModel = buildAddContactViewModel(
        {
          crn,
          slug: contactType,
          contactCode: res.locals.contactCode,
          sentences: res.locals.sentences || [],
          personName,
          formValues: {},
          isVisor,
          responsibleOfficer: showResponsibleOfficer,
          responsibleOfficerForename: getStringValue(res.locals.responsibleOfficerForename),
          responsibleOfficerSurname: getStringValue(res.locals.responsibleOfficerSurname),
          csrfToken: getStringValue(res.locals.csrfToken),
          backUrl: resolveBackUrl(req.query?.backUrl, crn),
          documentTemplates: res.locals.documentTemplates,
          outcomeCodes: res.locals.outcomeCodes,
          contactTypes: res.locals.contactTypes,
        },
        res.locals.flags,
      )
      return res.render('pages/contacts/add-contact-type', viewModel)
    }
  },
  postAddContactType: (masApiClient: MasApiClient): RequestHandler => {
    return async (req, res, next) => {
      const { crn } = req.params as Record<string, string>
      const slug = req.params.contactType as string
      if (!isContactTypeValid(slug, res.locals.flags, res.locals.contactTypes)) {
        return next(createError(404, 'Not found'))
      }
      await sendAuditMessage(res, AuditAction.ADD_CONTACT, crn, SubjectType.CRN)
      const { username } = res.locals.user
      const sentence = getStringValue(req.body?.sentence)
      const title = getStringValue(req.body?.title)
      const details = getStringValue(req.body?.details)
      const sensitivity = getStringValue(req.body?.sensitivity)
      const visor = getStringValue(req.body?.visor)
      const alertResponsibleOfficer = getStringValue(req.body?.alertResponsibleOfficer)
      const date = getStringValue(req.body?.date)
      const time = getStringValue(req.body?.time)
      const outcomeCode = getStringValue(req.body?.outcomeCode)
      const contactTypes = res.locals.flags?.enableCheckOutcomes20261124Squad3
        ? res.locals.contactTypes
        : ContactTypeOptions(res.locals.flags)
      const selectedContactType = contactTypes.find((c: ContactTypeOption) => slugify(c.description) === slug)!
      const contactService = new ContactService(masApiClient)
      const pp = await masApiClient.getProbationPractitioner(crn, username)

      const staffCode = pp?.code || 'UNKNOWN'
      const teamCode = pp?.team?.code || 'UNKNOWN'
      const eventId = sentence === 'PERSON_LEVEL_CONTACT' ? null : Number(sentence)
      const payload: CreateContactRequest = {
        date: formattedDate(date),
        time,
        staffCode,
        teamCode,
        type: selectedContactType.code,
        eventId,
        requirementId: null,
        description: title || undefined,
        notes: details || '',
        outcomeCode: outcomeCode || undefined,
        alert: alertResponsibleOfficer === 'Yes',
        sensitive: sensitivity === 'Yes',
        visorReport: visor === 'Yes',
      }
      const { id: contactId } = await contactService.createContact(crn, payload, username)
      if (req.file) {
        try {
          await contactService.patchDocuments(crn, contactId.toString(), req.file, username)
          return res.redirect(`${config.manageProbationUrl}/case/${crn}/activity-log?showSuccessBanner=true`)
        } catch {
          return res.redirect(
            `${config.manageProbationUrl}/case/${crn}/activity-log?showSuccessBanner=true&uploadFailed=true`,
          )
        }
      }

      return res.redirect(`${config.manageProbationUrl}/case/${crn}/activity-log?showSuccessBanner=true`)
    }
  },
}

export default addContactController
