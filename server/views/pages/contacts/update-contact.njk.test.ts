import * as cheerio from 'cheerio'
import httpMocks from 'node-mocks-http'
import { createNunjucksTestEnv } from '../../../testutils/nunjucksTestEnv'
import { CONTACT_DETAILS_MAX_LENGTH } from '../../../utils/validationUtils'
import { Name, PersonContact } from '../../../data/model/contacts'

type ErrorMessage = {
  [name: string]: string
}

type OutcomeItem = {
  text: string
  value: string
  checked: boolean
}

type OutcomeSection = {
  legend: string
  type: string
  items: OutcomeItem[]
}

type Template = {
  link: string
  name: string
}

type TestModel = {
  flags: Record<string, boolean>
  errorMessages?: ErrorMessage
  formValues?: Record<string, string>
  crn: string
  displayName: string
  contactId: string
  isOutcome: boolean
  csrfToken: string
  outcomeSection?: OutcomeSection
  outcomeLabel?: string
  detailsMaxLength: number
  responsibleOfficer: string
  responsibleOfficerForename: string
  responsibleOfficerSurname: string
  dateToday: string
  templates?: Template[]
  isEarlyTermination: boolean
  currentOutcome?: string
  contact?: PersonContact
  manageProbationUrl?: string
  headerPersonName?: Name
}

const mockContact: Partial<PersonContact> = {
  appointment: {
    id: '2533',
    type: 'eMail/Text to PoP',
    startDateTime: '2026-05-06T09:28:01+01:00',
    appointmentNotes: [
      {
        id: 0,
        createdBy: 'J dsd',
        createdByDate: '2026-05-06',
        note: '[DEV] Mocked notes',
        hasNotesBeenTruncated: false,
      },
    ],
    isSensitive: false,
    wasAbsent: false,
    officer: {
      code: 'N56A174',
      name: {
        forename: 'Jane',
        surname: 'Smith',
      },
      teamCode: 'N11',
      providerCode: 'N12',
      username: 'J20',
    },
    isInitial: false,
    isNationalStandard: false,
    rescheduled: false,
    rescheduledStaff: false,
    rescheduledPop: false,
    absentWaitingEvidence: false,
    documents: [
      {
        id: 'doc-001',
        name: 'This is a sample pdf.pdf',
        createdAt: '2026-06-16T19:06:38+01:00',
        lastUpdated: '2026-06-16T19:06:38+01:00',
      },
    ],
    isRarRelated: false,
    acceptableAbsence: false,
    isAppointment: false,
    isCommunication: true,
    isSystemContact: false,
    isEmailOrTextFromPop: false,
    isPhoneCallFromPop: false,
    isEmailOrTextToPop: true,
    isPhoneCallToPop: false,
    isInPast: true,
    alert: true,
    isPastAppointment: false,
    lastUpdated: '2026-05-06T09:28:01+01:00',
    lastUpdatedBy: {
      forename: 'Manage People on Probation',
      surname: 'Service',
    },
    deliusManaged: true,
    isVisor: false,
    displayName: 'Email or text to person on probation',
  },
  documents: [
    {
      id: 'doc-001',
      name: 'This is a sample pdf.pdf',
      createdAt: '2026-06-16T19:06:38+01:00',
      lastUpdated: '2026-06-16T19:06:38+01:00',
      author: { forename: 'Shilpa', surname: 'basu' },
    },
  ],
}

const baseModel: TestModel = {
  flags: {},
  crn: 'X000001',
  displayName: 'Page title NS',
  contactId: '',
  isOutcome: false,
  csrfToken: '',
  detailsMaxLength: CONTACT_DETAILS_MAX_LENGTH,
  responsibleOfficer: '',
  responsibleOfficerForename: '',
  responsibleOfficerSurname: '',
  dateToday: '',
  isEarlyTermination: false,
  manageProbationUrl: 'manageUrl',
  contact: mockContact as PersonContact,
  headerPersonName: {
    forename: 'Forename',
    surname: 'Surname',
  },
}

const render = (model = {} as Partial<TestModel>) => {
  const input = {
    ...baseModel,
    ...model,
  }
  const req = httpMocks.createRequest()
  const res = httpMocks.createResponse({
    locals: input,
  })
  const env = createNunjucksTestEnv(req, res)
  return cheerio.load(env.render('pages/contacts/update-contact.njk', input))
}
describe('Update contact page', () => {
  it('breadcrumbs are shown with correct urls', () => {
    const $ = render()
    expect($('.govuk-breadcrumbs__list-item').eq(0).find('a').text()).toEqual('Cases')
    expect($('.govuk-breadcrumbs__list-item').eq(0).find('a').attr('href')).toEqual('manageUrl/case')
    expect($('.govuk-breadcrumbs__list-item').eq(1).find('a').text()).toEqual('Forename Surname')
    expect($('.govuk-breadcrumbs__list-item').eq(1).find('a').attr('href')).toEqual('manageUrl/case/X000001')
    expect($('.govuk-breadcrumbs__list-item').eq(2).find('a').text()).toEqual('Contacts')
    expect($('.govuk-breadcrumbs__list-item').eq(2).find('a').attr('href')).toEqual(
      'manageUrl/case/X000001/activity-log',
    )
    expect($('.govuk-breadcrumbs__list-item').eq(3).text()).toEqual('Update a contact')
  })

  describe('errorSummary', () => {
    it('errorMessage summary not shown by default', () => {
      const $ = render()
      expect($('.govuk-error-summary')).toHaveLength(0)
    })

    it('errorMessages are shown correctly if errors occur', () => {
      const $ = render({
        errorMessages: {
          date: 'Missing date',
          outcome: 'Missing outcome',
        },
      })
      expect($('.govuk-error-summary')).toHaveLength(1)
      expect($('.govuk-error-summary__title').text()).toContain('There is a problem')
      expect($('.govuk-error-summary__list').find('a').eq(0).text()).toEqual('Missing date')
      expect($('.govuk-error-summary__list').find('a').eq(0).attr('href')).toEqual('#date')
      expect($('.govuk-error-summary__list').find('a').eq(1).text()).toEqual('Missing outcome')
      expect($('.govuk-error-summary__list').find('a').eq(1).attr('href')).toEqual('#outcome')
    })
  })

  describe('Early termination contacts', () => {
    const flags = {
      enableEarlyTermination20261103Squad3: true,
    }

    describe('Outcome based banners', () => {
      it('currentOutcome is ET03', () => {
        const $ = render({
          flags,
          isEarlyTermination: true,
          currentOutcome: 'ET03',
        })
        expect($('.moj-alert--information').text()).toContain(
          'Your early termination request has been approved by the panel.',
        )
        expect($('[data-qa="noUpdates"]').text()).toContain('The panel has approved the early termination request.')
      })

      it('currentOutcome is ET04', () => {
        const $ = render({
          flags,
          isEarlyTermination: true,
          currentOutcome: 'ET04',
        })
        expect($('.moj-alert--information').text()).toContain(
          'Forename has been informed of their early termination approval.',
        )
        expect($('[data-qa="noUpdates"]').text()).toContain('The approval letter has been sent.')
      })

      it('currentOutcome is ET06', () => {
        const $ = render({
          flags,
          isEarlyTermination: true,
          currentOutcome: 'ET06',
        })
        expect($('.moj-alert--information').text()).toContain(
          'Your early termination request has been declined by the panel.',
        )
      })
    })

    it('shows NAT tips section', () => {
      const $ = render({
        flags,
        isEarlyTermination: true,
      })

      expect($('[data-qa="NATTips"]')).toHaveLength(1)
    })
  })

  it('title is correct and in sentence case', () => {
    const $ = render()
    expect($('.govuk-heading-l').eq(0).text()).toContain('Update contact about page title NS')
  })
})
