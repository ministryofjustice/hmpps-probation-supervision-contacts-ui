import type { RequestHandler } from 'express'
import { DateTime } from 'luxon'
import { validateWithSpec, countTextareaChars, CONTACT_DETAILS_MAX_LENGTH } from '../../utils/validationUtils'
import { updateContactValidation } from '../../properties/validation/updateContact'
import { OutcomeContactTypeDetails } from '../../data/model/outcomeContactTypes'
import { buildUpdateContactViewModelWithOutcome } from '../../services/updateContactViewModel'
import { showOfficer } from '../../data/model/contants'
import { TemplateDetails } from '../../data/model/contacts'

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

const updateContact: RequestHandler = (req, res, next) => {
  const body = (req.body || {}) as Record<string, string | boolean>
  const { crn, contactId } = req.params as Record<string, string>
  const formValues = getFormValues(body)

  body.date = formValues.date
  body.time = formValues.time
  body.sensitivity = formValues.sensitivity
  const { contact } = res.locals

  let displayName = res.locals?.contact.appointment?.displayName

  if (!displayName) {
    displayName = res.locals?.contact?.appointment?.type
  }

  const contactDetails = OutcomeContactTypeDetails(res.locals.flags).find(item => item.description === displayName)
  const contactDetailsOutcomes = res.locals.flags?.enableCheckOutcomes20261124Squad3
    ? contactDetails?.outcomes?.filter(outcome => res.locals.outcomeCodes?.includes(outcome.value))
    : contactDetails?.outcomes
  const outcomeRequired = contactDetailsOutcomes?.length > 1
  const responsibleOfficer: string | undefined = !res.locals.isResponsibleOfficer ? showOfficer : undefined

  const validationErrors = validateWithSpec(body, updateContactValidation(outcomeRequired, responsibleOfficer))

  const errorMessages = {
    ...(res.locals.errorMessages ?? {}),
    ...validationErrors,
  }

  const detailsRaw = getStringValue(body.details)
  const detailsLength = countTextareaChars(detailsRaw)

  const isOutcome = contactDetailsOutcomes?.length > 0
  let outcomeSection
  let outcomeLabel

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

  if (detailsLength > CONTACT_DETAILS_MAX_LENGTH) {
    const excess = detailsLength - CONTACT_DETAILS_MAX_LENGTH
    errorMessages.details = `You have entered ${excess} characters too many`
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

  if (Object.keys(errorMessages).length) {
    res.locals.errorMessages = errorMessages
    return res.render('pages/contacts/update-contact', {
      ...res.locals,
      errorMessages,
      formValues,
      crn,
      displayName,
      contactId,
      isOutcome,
      csrfToken: res.locals.csrfToken,
      outcomeSection,
      outcomeLabel,
      detailsMaxLength: CONTACT_DETAILS_MAX_LENGTH,
      responsibleOfficer,
      responsibleOfficerForename: getStringValue(res.locals.responsibleOfficerForename),
      responsibleOfficerSurname: getStringValue(res.locals.responsibleOfficerSurname),
      dateToday: DateTime.now().toFormat('d/M/yyyy'),
      templates,
      isEarlyTermination,
    })
  }

  return next()
}

export default updateContact
