import type { RequestHandler } from 'express'
import { validateWithSpec, countTextareaChars, CONTACT_DETAILS_MAX_LENGTH } from '../../utils/validationUtils'
import { addContactValidation } from '../../properties/validation/addContactType'
import { buildAddContactViewModel } from '../../services/addContactViewModel'
import { resolveBackUrl } from '../../utils/backLink'
import { getContactTypeDetailBySlug } from '../../services/contactTypeDetails'
import { ContactTypeFullDetail } from '../../data/model/contactInfo'
import { slugify } from '../../utils/slugify'

const getStringValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : ''
  }
  return typeof value === 'string' ? value : ''
}

const getFormValues = (body: Record<string, unknown>): Record<string, string> =>
  Object.entries(body).reduce<Record<string, string>>((accumulator, [key, value]) => {
    accumulator[key] = getStringValue(value)
    return accumulator
  }, {})

const addContactType: RequestHandler = (req, res, next) => {
  const crn = getStringValue(req.params?.crn)
  const responsibleOfficer = getStringValue(req.body?.responsibleOfficer)
  const isVisor = getStringValue(req.body?.isVisor)
  const responsibleOfficerSurname = getStringValue(req.body?.responsibleOfficerSurname)
  const responsibleOfficerForename = getStringValue(req.body?.responsibleOfficerForename)
  const formValues = getFormValues(req.body as Record<string, unknown>)
  const rawSlug = getStringValue(req.params?.contactType)
  const slug = rawSlug.replace(/^add-/, '')
  const detail = res.locals.flags?.enableCheckOutcomes20261124Squad3
    ? (res.locals.contactTypes as ContactTypeFullDetail[])?.find(entry => slugify(entry.description) === slug)
    : getContactTypeDetailBySlug(slug, res.locals.flags)

  const validationErrors = validateWithSpec(
    req.body,
    addContactValidation({
      responsibleOfficer,
      isVisor,
      outcomeRequired: !!detail?.mandatoryOutcome,
    }),
  )

  const errorMessages = {
    ...(res.locals.errorMessages ?? {}),
    ...validationErrors,
  }

  const detailsRaw = typeof req.body?.details === 'string' ? req.body.details : ''
  const detailsLength = countTextareaChars(detailsRaw)
  if (detailsLength > CONTACT_DETAILS_MAX_LENGTH) {
    const excess = detailsLength - CONTACT_DETAILS_MAX_LENGTH
    errorMessages.details = `You have entered ${excess} characters too many`
  }

  if (Object.keys(errorMessages).length) {
    res.locals.errorMessages = errorMessages
    const headerName = res.locals.headerPersonName
    const personName = `${headerName?.forename || ''} ${headerName?.surname || ''}`.trim()
    const viewModel = buildAddContactViewModel(
      {
        crn,
        slug,
        contactCode: res.locals.contactCode,
        sentences: res.locals.sentences || [],
        personName,
        formValues,
        isVisor,
        responsibleOfficer,
        responsibleOfficerForename,
        responsibleOfficerSurname,
        csrfToken: getStringValue(res.locals.csrfToken),
        backUrl: resolveBackUrl(req.query?.backUrl, crn),
        documentTemplates: res.locals.documentTemplates,
        outcomeCodes: res.locals.outcomeCodes,
        contactTypes: res.locals.contactTypes,
      },
      res.locals.flags,
    )
    return res.render('pages/contacts/add-contact-type', {
      ...viewModel,
      errorMessages,
    })
  }
  return next()
}

export default addContactType
