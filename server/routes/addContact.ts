import { Router } from 'express'
import type { Services } from '../services'
import { populateFrequentContactTypes } from '../middleware/populateContactTypes'
import { isResponsibleOfficerMiddleware } from '../middleware/isResponsibleOfficer'
import { getSentences } from '../middleware/getSentences'
import { getPersonalDetails } from '../middleware/getPersonalDetails'
import { getTierDetails } from '../middleware/getTierDetailsV3'
import { getSupervisionPackage } from '../middleware/getSupervisionPackage'
import addContactType from '../middleware/validation/addContactType'
import { multerErrorHandler } from '../middleware/validation/multerErrorHandler'
import controllers from '../controllers'
import validateCrnParam from '../middleware/validateCrnParam'
import { getPersonRiskFlags } from '../middleware/getPersonRiskFlags'
import { setCollapsibleRiskFlags } from '../middleware/setCollapsibleRiskFlags'
import { downloadDocument } from '../middleware/downloadDocument'
import { getTemplates } from '../middleware/getTemplates'
import { getContactCode } from '../middleware/getContactCode'
import { getContactOutcomes } from '../middleware/getContactOutcomes'
import { getContactTypes } from '../middleware/getContactTypes'

export default function addContactRoutes(
  router: Router,
  { masApiClient, tierApiClient, arnsComponents, mpopComponents, hmppsAuthClient }: Services,
): void {
  router.param('crn', validateCrnParam)
  const populateFrequent = populateFrequentContactTypes()
  const loadPersonalDetails = getPersonalDetails(
    masApiClient,
    tierApiClient,
    arnsComponents,
    hmppsAuthClient,
    mpopComponents,
  )
  const loadTierDetails = getTierDetails(hmppsAuthClient, mpopComponents)
  const loadSupervisionPackage = getSupervisionPackage(hmppsAuthClient, mpopComponents)
  const loadContactFormDeps = [
    loadSupervisionPackage,
    loadPersonalDetails,
    isResponsibleOfficerMiddleware(masApiClient),
    getPersonRiskFlags(hmppsAuthClient, mpopComponents),
    getSentences(masApiClient),
    loadTierDetails,
    setCollapsibleRiskFlags,
    getContactTypes(masApiClient),
    getContactCode,
    getTemplates(masApiClient),
    getContactOutcomes(masApiClient),
  ]

  router.get(
    '/case/:crn/add-frequently-used-contact',
    loadSupervisionPackage,
    loadPersonalDetails,
    getPersonRiskFlags(hmppsAuthClient, mpopComponents),
    loadTierDetails,
    setCollapsibleRiskFlags,
    getContactTypes(masApiClient),
    populateFrequent,
    controllers.addContact.getFrequentlyUsedContact(),
  )

  router.get(
    '/case/:crn/contacts/find-contact-to-add',
    loadSupervisionPackage,
    loadPersonalDetails,
    getPersonRiskFlags(hmppsAuthClient, mpopComponents),
    loadTierDetails,
    setCollapsibleRiskFlags,
    getContactTypes(masApiClient),
    populateFrequent,
    controllers.addContact.getSearchByCategory(),
  )

  router.get(
    '/case/:crn/contacts/search-keyword',
    loadSupervisionPackage,
    loadPersonalDetails,
    getPersonRiskFlags(hmppsAuthClient, mpopComponents),
    loadTierDetails,
    setCollapsibleRiskFlags,
    getContactTypes(masApiClient),
    populateFrequent,
    controllers.addContact.getSearchByKeyword(),
  )

  router.get(
    '/case/:crn/contacts/add-:contactType',
    ...loadContactFormDeps,
    controllers.addContact.getAddContactType(masApiClient),
  )

  router.post(
    '/case/:crn/contacts/add-:contactType',
    multerErrorHandler('fileUpload'),
    ...loadContactFormDeps,
    addContactType,
    controllers.addContact.postAddContactType(masApiClient),
  )

  router.get('/contacts/types/:contactType/documents/:name', downloadDocument(masApiClient))
}
