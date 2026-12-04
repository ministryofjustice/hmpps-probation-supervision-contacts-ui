import type { Request, Response } from 'express'
import MasApiClient from '../data/masApiClient'
import ContactService from '../services/contactService'
import addContactController from './addContact'
import sendAuditMessage, { AuditAction, SubjectType } from '../middleware/sendAuditMessage'
import { buildCategoryCheckboxItems } from '../services/contactCategorySearch'
import { FrequentlyUsedContactTypeOptions, ContactTypeOptions } from '../data/model/contactTypes'

jest.mock('../services/contactService')
jest.mock('../middleware/sendAuditMessage')

const MockContactService = ContactService as jest.MockedClass<typeof ContactService>
const mockSendAuditMessage = sendAuditMessage as jest.Mock
function createRes(locals: Record<string, unknown> = {}): Response {
  return {
    locals: { user: { username: 'test-user' }, ...locals },
    render: jest.fn(),
    redirect: jest.fn(),
  } as unknown as Response
}

function createReq(overrides: Partial<Request> = {}): Request {
  return {
    params: {},
    body: {},
    query: {},
    session: { data: {} },
    get: jest.fn().mockReturnValue(''),
    ...overrides,
  } as unknown as Request
}

describe('addContactController', () => {
  let mockMasApiClient: jest.Mocked<
    Pick<MasApiClient, 'getUserProviders' | 'getOverview' | 'getProbationPractitioner' | 'getDocumentTemplates'>
  >
  let mockCreateContact: jest.Mock
  let mockPatchDocuments: jest.Mock
  let next: jest.Mock

  beforeEach(() => {
    jest.resetAllMocks()
    next = jest.fn()
    mockMasApiClient = {
      getUserProviders: jest.fn().mockResolvedValue({
        defaultUserDetails: { staffCode: 'USER999', username: 'test-user', homeArea: 'N99', team: 'Team One' },
        teams: [{ description: 'Uset Team', code: 'N99' }],
      }),
      getOverview: jest.fn().mockResolvedValue({ registrations: [] }),
      getProbationPractitioner: jest.fn().mockResolvedValue({
        code: 'N01A001',
        name: { forename: 'jane', surname: 'doe' },
        provider: { code: 'N01', name: 'NPS North West' },
        team: { description: 'Team One', code: 'N01T01' },
        unallocated: false,
        username: 'PRACTITIONER1',
      }),
      getDocumentTemplates: jest.fn().mockResolvedValue([]),
    }
    mockCreateContact = jest.fn().mockResolvedValue({ id: 1 })
    mockPatchDocuments = jest.fn().mockResolvedValue(undefined)
    MockContactService.mockImplementation(
      () => ({ createContact: mockCreateContact, patchDocuments: mockPatchDocuments }) as any,
    )
  })

  describe('getFrequentlyUsedContact', () => {
    it('renders the add-frequently-used-contact page with correct locals', async () => {
      const req = createReq({ params: { crn: 'X123456' } })
      const res = createRes({ csrfToken: 'token' })

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      expect(mockSendAuditMessage).toHaveBeenCalledWith(
        res,
        AuditAction.VIEW_ADD_FREQUENTLY_USED_CONTACT,
        'X123456',
        SubjectType.CRN,
      )
      expect(res.render).toHaveBeenCalledWith(
        'pages/contacts/add-frequently-used-contact',
        expect.objectContaining({
          crn: 'X123456',
          csrfToken: 'token',
        }),
      )
    })

    it('includes contactLogUrl and ndeliusDeepLinkUrl', async () => {
      const req = createReq({ params: { crn: 'X123456' } })
      const res = createRes()

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.contactLogUrl).toContain('X123456')
      expect(renderArgs.ndeliusDeepLinkUrl).toContain('X123456')
    })

    it('redirects to arrange-appointment when appointment query is set', async () => {
      jest.spyOn(crypto, 'randomUUID').mockReturnValue('test-uuid' as ReturnType<typeof crypto.randomUUID>)
      const req = createReq({ params: { crn: 'X123456' }, query: { contactType: 'APPOINTMENT' } })
      const res = createRes()

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/case/X123456/arrange-appointment/'))
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('test-uuid'))
    })

    it('passes contactTypeLinksJson as a JSON array of {text, href} objects', async () => {
      const req = createReq({ params: { crn: 'X123456' } })
      const res = createRes({ contactTypes: FrequentlyUsedContactTypeOptions({}) })

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(typeof renderArgs.contactTypeLinksJson).toBe('string')
      const parsed = JSON.parse(renderArgs.contactTypeLinksJson)
      expect(Array.isArray(parsed)).toBe(true)
      expect(parsed.length).toBeGreaterThan(0)
      expect(parsed[0]).toMatchObject({
        text: expect.any(String),
        href: expect.stringContaining('/case/X123456/contacts/add-'),
      })
    })

    it('does not duplicate entries in contactTypeLinksJson', async () => {
      const req = createReq({ params: { crn: 'X123456' } })
      const res = createRes({ contactTypes: FrequentlyUsedContactTypeOptions({}) })

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      const contactTypes = JSON.parse(renderArgs.contactTypeLinksJson).map((c: any) => c.text)
      expect(contactTypes).toHaveLength(new Set(contactTypes).size)
      expect(contactTypes.filter((text: string) => text === 'IPP progression panel')).toHaveLength(1)
    })

    describe('early termination contact type', () => {
      const run = async (flags: Record<string, boolean>) => {
        const req = createReq({ params: { crn: 'X123456' } })
        const res = createRes({ flags, contactTypes: FrequentlyUsedContactTypeOptions(flags) })
        await addContactController.getFrequentlyUsedContact()(req, res, next)
        return (res.render as jest.Mock).mock.calls[0][1]
      }

      it('excludes early termination from frequentlyUsedContacts and contactTypeLinksJson when the flag is off', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: false })

        expect(args.frequentlyUsedContacts.map((c: any) => c.text)).not.toContain('Early termination request')
        expect(JSON.parse(args.contactTypeLinksJson).map((c: any) => c.text)).not.toContain('Early termination request')
        expect(args.contactTypeLinksJson).not.toContain('early-termination')
      })

      it('includes early termination in both when the flag is on', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: true })

        expect(args.frequentlyUsedContacts.map((c: any) => c.text)).toContain('Early termination request')
        expect(JSON.parse(args.contactTypeLinksJson).map((c: any) => c.text)).toContain('Early termination request')
      })
    })
  })

  describe('getAddContactType', () => {
    it('renders add-contact-type page with correct locals', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'police-liaison' } })
      const res = createRes({
        isResponsibleOfficer: true,
        sentences: [],
        csrfToken: 'csrf',
        responsibleOfficerForename: 'Jane',
        responsibleOfficerSurname: 'Doe',
      })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockSendAuditMessage).toHaveBeenCalledWith(res, AuditAction.VIEW_ADD_CONTACT, 'X123456', SubjectType.CRN)
      expect(res.render).toHaveBeenCalledWith(
        'pages/contacts/add-contact-type',
        expect.objectContaining({
          crn: 'X123456',
          contactTypeName: 'Police liaison',
          relatesToOptions: expect.any(Array),
        }),
      )
    })

    it('returns 404 when the contact type is unavailable', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'early-termination-request' } })
      const res = createRes()

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(next).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }))
      expect(res.render).not.toHaveBeenCalled()
    })

    it('sets responsibleOfficer to SHOW_OFFICER when user is not responsible officer', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' } })
      const res = createRes({ isResponsibleOfficer: false })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.responsibleOfficer).toBe('SHOW_OFFICER')
    })

    it('sets responsibleOfficer to undefined when user is responsible officer', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' } })
      const res = createRes({ isResponsibleOfficer: true })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.responsibleOfficer).toBeUndefined()
    })

    it('sets isVisor to SHOW_VISOR when registrations include visor', async () => {
      mockMasApiClient.getOverview.mockResolvedValue({ registrations: ['VISOR', 'Restraining Order'] })
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' } })
      const res = createRes()

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.isVisor).toBe('SHOW_VISOR')
    })

    it('sets isVisor to undefined when registrations do not include visor', async () => {
      mockMasApiClient.getOverview.mockResolvedValue({ registrations: ['Restraining Order'] })
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' } })
      const res = createRes()

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.isVisor).toBeUndefined()
    })

    it('sets isVisor to undefined when overview is null', async () => {
      mockMasApiClient.getOverview.mockResolvedValue(null)
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' } })
      const res = createRes()

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.isVisor).toBeUndefined()
    })

    it('renders person-only contacts without relates-to options and normalises string values', async () => {
      const req = createReq({
        params: { crn: ['X123456'], contactType: ['accommodation-evidence'] } as any,
      })
      const res = createRes({
        isResponsibleOfficer: false,
        sentences: [],
        csrfToken: ['csrf-token'],
        responsibleOfficerForename: ['jane'],
        responsibleOfficerSurname: ['doe'],
      })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.crn).toBe('X123456')
      expect(renderArgs.contactTypeName).toBe('Accommodation evidence')
      expect(renderArgs.showRelatesToQuestion).toBe(false)
      expect(renderArgs.formValues.sentence).toBe('PERSON_LEVEL_CONTACT')
      expect(renderArgs.csrfToken).toBe('csrf-token')
      expect(renderArgs.responsibleOfficerForename).toBe('Jane')
      expect(renderArgs.responsibleOfficerSurname).toBe('Doe')
    })

    it('renders guidance for configured no outcome contacts', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'mappa-level-setting-process' } })
      const res = createRes({
        isResponsibleOfficer: true,
        sentences: [{ id: 1, order: { description: 'Community Order 1', startDate: '2024-06-15' } }],
      })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.guidance).toEqual({
        paragraphs: ["You must notify the prison of the MAPPA level, and record that you've done this."],
        insertText: "You must notify the prison of the MAPPA level, and record that you've done this.",
      })
      expect(renderArgs.showPersonOption).toBe(false)
      expect(renderArgs.showEventOptions).toBe(true)
    })

    it('renders an outcome section for outcome contacts', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'management-oversight' } })
      const res = createRes({
        isResponsibleOfficer: false,
        sentences: [],
      })

      await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      const renderArgs = (res.render as jest.Mock).mock.calls[0][1]
      expect(renderArgs.showRelatesToQuestion).toBe(false)
      expect(renderArgs.outcomeSection).toEqual({
        legend: 'Select an outcome',
        type: 'radios',
        items: expect.arrayContaining([
          expect.objectContaining({
            text: 'Management oversight decision',
            value: 'MO3',
          }),
        ]),
      })
    })
  })

  describe('postAddContactType', () => {
    const validBody = {
      sentence: '1',
      title: 'Meeting',
      details: 'Some notes',
      sensitivity: 'Yes',
      visor: 'No',
      alertResponsibleOfficer: 'No',
      date: '17/5/2024',
      time: '09:00',
      outcomeCode: 'MO27',
    }

    it('creates a contact and redirects to activity log', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' }, body: validBody })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockSendAuditMessage).toHaveBeenCalledWith(res, AuditAction.ADD_CONTACT, 'X123456', SubjectType.CRN)
      expect(mockCreateContact).toHaveBeenCalledWith(
        'X123456',
        expect.objectContaining({
          date: '2024-05-17',
          time: '09:00',
          staffCode: 'N01A001',
          teamCode: 'N01T01',
          type: 'CM3A',
          eventId: 1,
          outcomeCode: 'MO27',
          sensitive: true,
          visorReport: false,
          alert: false,
        }),
        'test-user',
      )
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/case/X123456/activity-log'))
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('showSuccessBanner=true'))
    })

    it('sets eventId to null when sentence is PERSON_LEVEL_CONTACT', async () => {
      const req = createReq({
        params: { crn: 'X123456', contactType: 'email-or-text-from-other' },
        body: { ...validBody, sentence: 'PERSON_LEVEL_CONTACT' },
      })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockCreateContact).toHaveBeenCalledWith('X123456', expect.objectContaining({ eventId: null }), 'test-user')
    })

    it('redirects with showSuccessBanner only when no file is attached', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'email-or-text-from-other' }, body: validBody })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockPatchDocuments).not.toHaveBeenCalled()
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('showSuccessBanner=true'))
      expect(res.redirect).not.toHaveBeenCalledWith(expect.stringContaining('uploadFailed=true'))
    })

    it('redirects with showSuccessBanner only when file upload succeeds and uses RO staff code', async () => {
      const mockFile = { buffer: Buffer.from('data'), originalname: 'test.pdf', mimetype: 'application/pdf' }

      const req = createReq({
        params: { crn: 'X123456', contactType: 'email-or-text-from-other' },
        body: validBody,
        file: mockFile as Express.Multer.File,
      })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)
      expect(mockCreateContact).toHaveBeenCalledWith(
        'X123456',
        expect.objectContaining({
          staffCode: 'N01A001',
          teamCode: 'N01T01',
        }),
        'test-user',
      )

      expect(mockPatchDocuments).toHaveBeenCalledWith('X123456', '1', mockFile, 'test-user')
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('showSuccessBanner=true'))
      expect(res.redirect).not.toHaveBeenCalledWith(expect.stringContaining('uploadFailed=true'))
    })

    it('redirects with uploadFailed=true when file upload fails', async () => {
      mockPatchDocuments.mockRejectedValue(new Error('Upload failed'))
      const mockFile = { buffer: Buffer.from('data'), originalname: 'test.pdf', mimetype: 'application/pdf' }
      const req = createReq({
        params: { crn: 'X123456', contactType: 'email-or-text-from-other' },
        body: validBody,
        file: mockFile as Express.Multer.File,
      })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockPatchDocuments).toHaveBeenCalledWith('X123456', '1', mockFile, 'test-user')
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('showSuccessBanner=true&uploadFailed=true'))
    })

    it('returns 404 and does not create a contact when the contact type is unavailable', async () => {
      const req = createReq({ params: { crn: 'X123456', contactType: 'early-termination-request' }, body: validBody })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(next).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }))
      expect(mockCreateContact).not.toHaveBeenCalled()
    })
  })

  describe('getSearchByCategory', () => {
    async function invokeCategory(reqOverrides: Partial<Parameters<typeof createReq>[0]> = {}) {
      const req = createReq({ params: { crn: 'X123456' }, ...reqOverrides })
      const res = createRes({ csrfToken: 'csrf-token', contactTypes: [] })
      await addContactController.getSearchByCategory()(req, res, next)
      return (res.render as jest.Mock).mock.calls[0][1]
    }

    it('renders empty form when navigating to tab with no action', async () => {
      const renderArgs = await invokeCategory({})

      expect(renderArgs.searchResults).toBeNull()
      expect(renderArgs.errorMessages).toBeUndefined()
      expect(renderArgs.searchByCategoryTabActive).toBe(true)
    })

    it('clears selections and results when action is clear', async () => {
      const renderArgs = await invokeCategory({ query: { action: 'clear' } })

      expect(renderArgs).toEqual(
        expect.objectContaining({
          crn: 'X123456',
          searchResults: null,
          searchByCategoryTabActive: true,
          lastCategories: '',
        }),
      )
    })

    it('renders validation error when form submitted with no categories selected', async () => {
      const renderArgs = await invokeCategory({
        query: { action: 'search', lastCategories: '6,8' },
      })

      expect(renderArgs.errorMessages).toEqual({ categories: 'Select a category' })
      expect(renderArgs.searchByCategoryTabActive).toBe(true)
      expect(renderArgs.lastCategories).toBe('6,8')
    })

    it('renders results when categories are selected', async () => {
      const renderArgs = await invokeCategory({
        query: { action: 'search', categories: ['6', '8'] },
      })

      expect(renderArgs.lastCategories).toBe('6,8')
      expect(renderArgs.categoryCheckboxItems.filter((i: any) => i.checked).map((i: any) => i.value)).toEqual([6, 8])
      expect(renderArgs.searchResults).toEqual(
        expect.objectContaining({ count: expect.any(Number), categories: expect.any(Array) }),
      )
      expect(renderArgs.searchByCategoryTabActive).toBe(true)
    })

    describe('early termination contact type', () => {
      const run = async (flags: Record<string, boolean>) => {
        const req = createReq({
          params: { crn: 'X123456' },
          query: { action: 'search', categories: ['8'] },
        })
        const res = createRes({ flags, contactTypes: ContactTypeOptions(flags) })
        await addContactController.getSearchByCategory()(req, res, next)
        return (res.render as jest.Mock).mock.calls[0][1]
      }

      it('excludes early termination from searchResults when the flag is off', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: false })

        expect(JSON.stringify(args.searchResults)).not.toContain('Early termination request')
      })

      it('includes early termination in searchResults when the flag is on', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: true })

        expect(JSON.stringify(args.searchResults)).toContain('Early termination request')
      })
    })
  })

  describe('getSearchByKeyword', () => {
    async function invokeKeyword(query: Record<string, string | string[]> = {}) {
      const req = createReq({ params: { crn: 'X123456' }, query })
      const res = createRes({ csrfToken: 'csrf-token', contactTypes: [] })
      await addContactController.getSearchByKeyword()(req, res, next)
      return (res.render as jest.Mock).mock.calls[0][1]
    }

    it('renders empty form when navigating to tab with no action', async () => {
      const renderArgs = await invokeKeyword({})

      expect(renderArgs.errorMessages).toBeUndefined()
      expect(renderArgs.keywordSearchResults).toBeNull()
      expect(renderArgs.searchByKeywordTabActive).toBe(true)
    })

    it('renders validation error when keyword is empty', async () => {
      const renderArgs = await invokeKeyword({ keyword: '', action: 'search' })

      expect(renderArgs.errorMessages).toEqual({ keyword: 'Enter a keyword or phrase' })
      expect(renderArgs.keywordSearchResults).toBeNull()
      expect(renderArgs.searchByKeywordTabActive).toBe(true)
    })

    it('renders validation error when keyword is whitespace only', async () => {
      const renderArgs = await invokeKeyword({ keyword: '   ', action: 'search' })

      expect(renderArgs.errorMessages).toEqual({ keyword: 'Enter a keyword or phrase' })
    })

    it('renders validation error for invalid characters', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'police!', action: 'search' })

      expect(renderArgs.errorMessages).toEqual({
        keyword: 'You can only search using letters, numbers, hyphens or dashes',
      })
      expect(renderArgs.keywordSearch).toBe('police!')
      expect(renderArgs.keywordSearchResults).toBeNull()
    })

    it('trims leading and trailing whitespace before searching', async () => {
      const withSpaces = await invokeKeyword({ keyword: '  police liaison  ', action: 'search' })
      const withoutSpaces = await invokeKeyword({ keyword: 'police liaison', action: 'search' })

      expect(withSpaces.keywordSearch).toBe('police liaison')
      expect(withSpaces.keywordSearchResults?.count).toBe(withoutSpaces.keywordSearchResults?.count)
    })

    it('accepts keywords with hyphens and spaces', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'police-liaison', action: 'search' })

      expect(renderArgs.errorMessages).toBeUndefined()
      expect(renderArgs.keywordSearchResults).not.toBeNull()
    })

    it('accepts keywords with en dash', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'Management oversight – home visit', action: 'search' })

      expect(renderArgs.errorMessages).toBeUndefined()
    })

    it('accepts keywords with plus sign', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'Job Centre+', action: 'search' })

      expect(renderArgs.errorMessages).toBeUndefined()
    })

    it('renders results for a valid keyword that matches contacts', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'police liaison', action: 'search' })

      expect(renderArgs.keywordSearchResults).toEqual(
        expect.objectContaining({ keyword: 'police liaison', count: expect.any(Number), items: expect.any(Array) }),
      )
      expect(renderArgs.keywordSearchResults.count).toBeGreaterThan(0)
      expect(renderArgs.searchByKeywordTabActive).toBe(true)
    })

    it('renders zero results for a valid keyword that matches nothing', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'zzznomatch', action: 'search' })

      expect(renderArgs.keywordSearchResults.count).toBe(0)
      expect(renderArgs.keywordSearchResults.items).toEqual([])
    })

    it('passes contactTypeLinksJson as a JSON array of {text, href} objects for the autocomplete', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'police', action: 'search' })

      expect(typeof renderArgs.contactTypeLinksJson).toBe('string')
      const parsed = JSON.parse(renderArgs.contactTypeLinksJson)
      expect(Array.isArray(parsed)).toBe(true)
      expect(parsed[0]).toMatchObject({
        text: expect.any(String),
        href: expect.stringContaining('/case/X123456/contacts/add-'),
      })
    })

    it('does not duplicate entries in contactTypeLinksJson for the autocomplete', async () => {
      const renderArgs = await invokeKeyword({ keyword: 'IPP', action: 'search' })

      const contactTypes = JSON.parse(renderArgs.contactTypeLinksJson).map((c: any) => c.text)
      expect(contactTypes).toHaveLength(new Set(contactTypes).size)
      expect(contactTypes.filter((text: string) => text === 'IPP progression panel')).toHaveLength(1)
    })

    it('treats non-string keyword query param as empty', async () => {
      const renderArgs = await invokeKeyword({ keyword: ['police', 'liaison'] as any, action: 'search' })

      expect(renderArgs.errorMessages).toEqual({ keyword: 'Enter a keyword or phrase' })
    })

    describe('early termination contact type', () => {
      const run = async (flags: Record<string, boolean>) => {
        const req = createReq({
          params: { crn: 'X123456' },
          query: { keyword: 'early termination', action: 'search' },
        })
        const res = createRes({ flags, contactTypes: ContactTypeOptions(flags) })
        await addContactController.getSearchByKeyword()(req, res, next)
        return (res.render as jest.Mock).mock.calls[0][1]
      }

      it('excludes early termination from searchResults when the flag is off', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: false })

        expect(JSON.stringify(args.keywordSearchResults)).not.toContain('Early termination request')

        // Used for autocomplete dropdown source
        expect(JSON.stringify(args.contactTypeLinksJson)).not.toContain('Early termination request')
      })

      it('includes early termination in searchResults when the flag is on', async () => {
        const args = await run({ enableEarlyTermination20261103Squad3: true })

        expect(JSON.stringify(args.keywordSearchResults)).toContain('Early termination request')

        // Used for autocomplete dropdown source
        expect(args.contactTypeLinksJson).toContain('Early termination request')
      })
    })
  })

  describe('back link handling', () => {
    const crn = 'X123456'
    const hrefsOf = (renderArgs: any) => [
      ...renderArgs.frequentlyUsedContacts.map((c: { href: string }) => c.href),
      ...JSON.parse(renderArgs.contactTypeLinksJson ?? '[]').map((c: { href: string }) => c.href),
    ]

    it('tags frequently used and autocomplete links with the frequently used page', async () => {
      const originalUrl = `/case/${crn}/add-frequently-used-contact`
      const req = createReq({ params: { crn }, originalUrl })
      const res = createRes({ contactTypes: FrequentlyUsedContactTypeOptions({}) })

      await addContactController.getFrequentlyUsedContact()(req, res, next)

      const hrefs = hrefsOf((res.render as jest.Mock).mock.calls[0][1])
      expect(hrefs.length).toBeGreaterThan(0)
      hrefs.forEach((href: string) => expect(href).toContain(`?backUrl=${encodeURIComponent(originalUrl)}`))
    })

    it('tags category search result links with the full search URL', async () => {
      const category = String(buildCategoryCheckboxItems([], {})[0].value)
      const originalUrl = `/case/${crn}/contacts/find-contact-to-add?action=search&categories=${encodeURIComponent(category)}`
      const req = createReq({ params: { crn }, originalUrl, query: { action: 'search', categories: category } })
      const res = createRes({ contactTypes: [] })

      await addContactController.getSearchByCategory()(req, res, next)

      const { searchResults } = (res.render as jest.Mock).mock.calls[0][1]
      const items = [
        ...searchResults.categories.flatMap((c: any) => [...c.items, ...c.subcategories.flatMap((s: any) => s.items)]),
      ]
      expect(items.length).toBeGreaterThan(0)
      items.forEach(item => expect(item.href).toContain(`?backUrl=${encodeURIComponent(originalUrl)}`))
    })

    it('tags keyword search result links with the full search URL', async () => {
      const originalUrl = `/case/${crn}/contacts/search-keyword?keyword=police&action=search`
      const req = createReq({ params: { crn }, originalUrl, query: { keyword: 'police', action: 'search' } })
      const res = createRes({ contactTypes: [] })

      await addContactController.getSearchByKeyword()(req, res, next)

      const { keywordSearchResults } = (res.render as jest.Mock).mock.calls[0][1]
      expect(keywordSearchResults.items.length).toBeGreaterThan(0)
      keywordSearchResults.items.forEach((item: { href: string }) =>
        expect(item.href).toContain(`?backUrl=${encodeURIComponent(originalUrl)}`),
      )
    })

    describe('getAddContactType backLink', () => {
      const run = async (query: Record<string, unknown>) => {
        const req = createReq({ params: { crn, contactType: 'police-liaison' }, query: query as any })
        const res = createRes({ isResponsibleOfficer: true, sentences: [] })
        await addContactController.getAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)
        return (res.render as jest.Mock).mock.calls[0][1]
      }

      it.each([
        `/case/${crn}/add-frequently-used-contact`,
        `/case/${crn}/contacts/find-contact-to-add?action=search&categories=Alert`,
        `/case/${crn}/contacts/search-keyword?keyword=police&action=search`,
      ])('uses %s as the back link', async backUrl => {
        expect((await run({ backUrl })).backLink).toBe(backUrl)
      })

      it.each([undefined, 'https://evil.com', '//evil.com', `/case/${crn}/contacts/add-police-liaison`])(
        'falls back to frequently used contacts for %s',
        async backUrl => {
          expect((await run({ backUrl })).backLink).toBe(`/case/${crn}/add-frequently-used-contact`)
        },
      )
    })

    it('falls back to probation practitioner details when staffCode or teamCode is UNKNOWN', async () => {
      mockMasApiClient.getUserProviders.mockResolvedValue({
        defaultUserDetails: {
          staffCode: 'UNKNOWN',
          username: 'test-user',
          homeArea: 'N99',
          team: 'Team One',
        },
        teams: [{ description: 'Different Team', code: 'N99' }],
      })

      mockMasApiClient.getProbationPractitioner.mockResolvedValue({
        code: 'N01A001',
        name: { forename: 'jane', surname: 'doe' },
        provider: { code: 'N01', name: 'NPS North West' },
        team: { description: 'Team One', code: 'N01T01' },
        unallocated: false,
        username: 'PRACTITIONER1',
      })

      const req = createReq({
        params: { crn: 'X123456', contactType: 'email-or-text-from-other' },
      })
      const res = createRes()

      await addContactController.postAddContactType(mockMasApiClient as unknown as MasApiClient)(req, res, next)

      expect(mockMasApiClient.getProbationPractitioner).toHaveBeenCalledWith('X123456', 'test-user')

      expect(mockCreateContact).toHaveBeenCalledWith(
        'X123456',
        expect.objectContaining({
          staffCode: 'N01A001',
          teamCode: 'N01T01',
        }),
        'test-user',
      )

      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/case/X123456/activity-log'))
    })
  })
})
