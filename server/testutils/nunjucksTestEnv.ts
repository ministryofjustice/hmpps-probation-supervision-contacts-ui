import nunjucks from 'nunjucks'
import path from 'path'
import { Request, Response } from 'express-serve-static-core'
import { arnsNunjucksSetup } from '@ministryofjustice/hmpps-arns-frontend-components-lib'
import { mpopNunjucksSetup, toSentenceCase } from '@ministryofjustice/hmpps-mpop-frontend-components-lib'
import fs from 'fs'
import { convertToTitleCase } from '../utils/convertToTitleCase'
import { dateWithYear } from '../utils/dateWithYear'
import { deliusDeepLinkUrl } from '../utils/deliusDeepLinkUrl'
import { govukTime } from '../utils/govukTime'
import { yearsSince } from '../utils/yearsSince'
import { dateWithDayAndWithYear } from '../utils/dateWithDayAndWithYear'
import { initialiseName } from '../utils/utils'
import { merge } from '../utils/merge'
import logger from '../../logger'

export const createNunjucksTestEnv = (_req?: Request, _res?: Response) => {
  let assetManifest: Record<string, string> = {}

  try {
    const assetMetadataPath = path.resolve(__dirname, '../../assets/manifest.json')
    assetManifest = JSON.parse(fs.readFileSync(assetMetadataPath, 'utf8'))
  } catch (e) {
    if (process.env.NODE_ENV !== 'test') {
      logger.error(e, 'Could not read asset manifest file')
    }
  }

  const env = nunjucks.configure(
    [
      path.join(__dirname, '../views'),
      'node_modules/govuk-frontend/dist',
      'node_modules/govuk-frontend/dist/components',
      'node_modules/@ministryofjustice/frontend',
      'node_modules/@ministryofjustice/frontend/moj/components',
      'node_modules/@ministryofjustice/probation-search-frontend/components',
      'node_modules/@ministryofjustice/hmpps-arns-frontend-components-lib/dist',
      'node_modules/@ministryofjustice/hmpps-mpop-frontend-components-lib/dist',
    ],
    {
      autoescape: true,
      noCache: true,
    },
  )

  env.addFilter('initialiseName', initialiseName)
  env.addFilter('assetMap', (url: string) => assetManifest[url] || url)
  env.addFilter('dateWithYear', dateWithYear)
  env.addFilter('yearsSince', yearsSince)
  env.addFilter('dateWithDayAndWithYear', dateWithDayAndWithYear)
  env.addFilter('govukTime', govukTime)
  env.addFilter('merge', merge)
  env.addFilter('convertToTitleCase', convertToTitleCase)
  env.addFilter('toSentenceCase', toSentenceCase)
  env.addGlobal('deliusDeepLinkUrl', deliusDeepLinkUrl)
  arnsNunjucksSetup(env)
  mpopNunjucksSetup(env)
  return env
}
