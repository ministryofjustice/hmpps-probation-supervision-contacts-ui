import type { RequestHandler } from 'express'
import { DateTime } from 'luxon'
import { OutcomeContactTypeDetails } from '../data/model/outcomeContactTypes'
import { toIsoDateTime } from '../utils/toDateandTime'
import { TemplateDetails, UpdateContactWithNoOutcome, UpdateContactWithOutcome } from '../data/model/contacts'
import MasApiClient from '../data/masApiClient'
import config from '../config'
import ContactService from '../services/contactService'
import { buildUpdateContactViewModelWithOutcome, updateContactOutcomeCode } from '../services/updateContactViewModel'
import { convertDateToIso } from '../utils/toDateOnly'
import { CONTACT_DETAILS_MAX_LENGTH } from '../utils/validationUtils'
import { showOfficer } from '../data/model/contants'
import { ContactTypeFullDetail } from '../data/model/contactInfo'
import { ContactOutcome, ContactTypeDetail } from '../data/model/noOutcomeContactTypes'

const getStringValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : ''
  }

  return typeof value === 'string' ? value : ''
}

const updateContactController = {
  getUpdateContact: (masApiClient: MasApiClient): RequestHandler => {
    return async (req, res, next) => {
      const { username } = res.locals.user
      const { crn, contactId } = req.params as Record<string, string>
      const fullNoteId = getStringValue(req.query?.fullNoteId)

      let { contact } = res.locals
      if (fullNoteId) {
        const contactService = new ContactService(masApiClient)
        const fullContact = await contactService.fullContactNote(crn, contactId, fullNoteId, username, res.locals.flags)

        if (fullContact) {
          const fullSingleNote = fullContact.appointment?.appointmentNote
          const existingNotes = contact.appointment?.appointmentNotes ?? []

          const mergedNotes = fullSingleNote
            ? [
                fullSingleNote,
                ...existingNotes.filter(
                  (note: { id?: string | number | null }) => String(note?.id) !== String(fullSingleNote.id),
                ),
              ]
            : existingNotes

          contact = {
            ...contact,
            appointment: {
              ...contact.appointment,
              appointmentNotes: mergedNotes,
            },
          }
        }
      }

      const displayName = contact.appointment?.displayName ?? contact.appointment?.type

      let contactDetails
      if (res.locals.flags?.enableCheckOutcomes20261124Squad3 && res.locals.contactTypes) {
        contactDetails = res.locals.contactTypes.find(
          (entry: ContactTypeFullDetail) => entry.description === displayName,
        )
      } else {
        contactDetails = OutcomeContactTypeDetails(res.locals.flags).find(item => item.description === displayName)
      }
      const contactDetailsOutcomes: ContactOutcome[] =
        (res.locals.flags?.enableCheckOutcomes20261124Squad3
          ? Object.values((contactDetails as ContactTypeFullDetail)?.outcomes ?? {}).filter(outcome =>
              res.locals.outcomeCodes?.includes(outcome.value),
            )
          : (contactDetails as ContactTypeDetail)?.outcomes) ?? []
      const isOutcome = contactDetailsOutcomes?.length > 0
      let outcomeSection
      let outcomeLabel
      const showResponsibleOfficer: string | undefined = !res.locals.isResponsibleOfficer ? showOfficer : undefined

      if (isOutcome) {
        const result = buildUpdateContactViewModelWithOutcome(
          {
            displayName,
            contact,
            outcomeCodes: res.locals.outcomeCodes,
          },
          res.locals.flags,
        )
        outcomeSection = result.outcomeSection
        outcomeLabel = result.outcomeLabel
      }
      const isEarlyTermination =
        res.locals.flags?.enableEarlyTermination20261103Squad3 && displayName === 'Early termination request'

      const templates: { link: string; name: string }[] = []
      if (res.locals.flags?.enableEarlyTermination20261103Squad3 && res.locals.contactCode) {
        ;(res.locals.documentTemplates as TemplateDetails[])?.forEach(template => {
          const link = `/contacts/types/${res.locals.contactCode}/documents/${template.name}`
          const { name } = template
          templates.push({ link, name })
        })
      }

      return res.render('pages/contacts/update-contact', {
        crn,
        displayName,
        contactId,
        contact,
        isOutcome,
        csrfToken: res.locals.csrfToken,
        outcomeSection,
        outcomeLabel,
        detailsMaxLength: CONTACT_DETAILS_MAX_LENGTH,
        responsibleOfficer: showResponsibleOfficer,
        responsibleOfficerForename: getStringValue(res.locals.responsibleOfficerForename),
        responsibleOfficerSurname: getStringValue(res.locals.responsibleOfficerSurname),
        dateToday: DateTime.now().toFormat('d/M/yyyy'),
        templates,
        isEarlyTermination,
      })
    }
  },

  postupdateContact: (masApiClient: MasApiClient): RequestHandler => {
    return async (req, res, next) => {
      const { crn, contactId } = req.params as Record<string, string>
      const { username } = res.locals.user
      const date = getStringValue(req.body?.date)
      const time = getStringValue(req.body?.time)
      let notes = getStringValue(req.body?.details)
      const alertResponsibleOfficer = getStringValue(req.body?.alertResponsibleOfficer)
      const sensitivity = res.locals.contact.appointment?.isSensitive || getStringValue(req.body?.sensitivity) === 'Yes'

      const { contact } = res.locals

      const displayName = contact.appointment?.displayName ?? contact.appointment?.type

      const existingNotes = res.locals.contact.appointment?.appointmentNotes[0]?.note
      const normaliseText = (value: string) => value.replace(/\r\n/g, '\n').trim()

      if (existingNotes && normaliseText(existingNotes) === normaliseText(notes)) {
        notes = ''
      }

      const isOutcome = res.locals.flags?.enableCheckOutcomes20261124Squad3
        ? res.locals.contactTypes.some(
            (entry: ContactTypeFullDetail) =>
              entry.description === displayName && Object.keys(entry.outcomes ?? {}).length > 0,
          )
        : OutcomeContactTypeDetails(res.locals.flags).some(item => item.description === displayName)

      const contactService = new ContactService(masApiClient)

      const formattedDateandTime = toIsoDateTime(date, time)

      if (isOutcome) {
        const outcomeCode = updateContactOutcomeCode(
          displayName,
          req.body?.outcomeCode,
          res.locals.flags,
          res.locals.outcomeCodes,
          res.locals.contactTypes,
        )

        const payload: UpdateContactWithOutcome = {
          date: convertDateToIso(date),
          time,
          notes: notes || '',
          sensitive: sensitivity,
          outcomeCode,
          enforcementActionCode: null,
          alert: alertResponsibleOfficer === 'Yes',
        }
        await contactService.updateContactWithOutcome(contactId, payload, username)
      } else {
        const payload: UpdateContactWithNoOutcome = {
          dateTime: formattedDateandTime,
          notes: notes || null,
          sensitiveFlag: sensitivity,
          alert: alertResponsibleOfficer === 'Yes',
        }

        await contactService.updateContactWithNoOutcome(contactId, payload, username)
      }

      if (req.file) {
        try {
          await contactService.patchDocuments(crn, contactId.toString(), req.file, username)

          return res.redirect(`${config.manageProbationUrl}/case/${crn}/activity/${contactId}?showSuccessBanner=true`)
        } catch {
          return res.redirect(
            `${config.manageProbationUrl}/case/${crn}/activity/${contactId}?showSuccessBanner=true&uploadFailed=true`,
          )
        }
      }

      return res.redirect(`${config.manageProbationUrl}/case/${crn}/activity/${contactId}?showSuccessBanner=true`)
    }
  },
}

export default updateContactController
