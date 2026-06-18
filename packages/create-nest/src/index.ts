import { styleText } from 'node:util'
import mri from 'mri'
import { determineAgent } from '@vercel/detect-agent'
import * as prompts from '@clack/prompts'
import fs from 'node:fs'
import path from 'node:path'
import { getTargetDirName } from './steps/getProjectName'
import { ensureEmptyDir } from './steps/ensureEmptyDir'

const { yellow } = createColors()

export interface ArgvParams {
  template?: string
  help?: boolean
  overwrite?: boolean
  immediate?: boolean
  interactive?: boolean
  eslint?: boolean
}

const argv = mri<ArgvParams>(process.argv.slice(2), {
  boolean: ['help', 'overwrite', 'immediate', 'interactive', 'eslint'],
  alias: {
    h: 'help',
    t: 'template',
    i: 'immediate',
  },
  string: ['template'],
})

// const cwd = process.cwd()

const HelpMessage = `\
Usage: create-nest [OPTION]... [DIRECTORY]

Create a new Nest project.

Options:
  -t, --template NAME                   use a specific template
  -i, --immediate / --no-immediate      install dependencies and start dev
  --eslint / --no-eslint                use ESLint instead of Oxlint (only for React templates)
  --overwrite                           remove existing files if target directory is not empty
  --interactive / --no-interactive      force interactive / non-interactive mode
  -h, --help                            display this help message

Available templates:
${yellow('common')}
`

type Framework = {
  name: string
  display: string
  color: ColorFunc
  variants: FrameworkVariant[]
}

type FrameworkVariant = {
  name: string
  display: string
  link?: `https://${string}`
  color: ColorFunc
  customCommand?: string
}

const FRAMEWORKS: Framework[] = [
  {
    name: 'common',
    display: 'Common',
    color: yellow,
    variants: [],
  },
]

type ColorFunc = (str: string) => string

type ColorName = Exclude<
  Parameters<typeof styleText>[0],
  any[] | readonly any[]
>

function createColors() {
  return new Proxy({} as Record<ColorName, ColorFunc>, {
    get(_, prop: ColorName) {
      return (str: string) => styleText(prop, str)
    },
  })
}

// const DefaultTargetDir = 'light-nest-project'

export const promptsCancel = () => prompts.cancel('Operation cancelled')

async function init() {
  console.log('arg -> ', argv)

  const argTargetDir = argv._[0]
    ? formatTargetDir(String(argv._[0]))
    : undefined
  const {
    template: argTemplate,
    overwrite: argOverwrite,
    // immediate: argImmediate,
    interactive = process.stdin.isTTY,
    // eslint: argEslint
  } = argv

  const hasHelp = argv.help
  if (hasHelp) {
    console.log(HelpMessage)
    return
  }

  const { isAgent } = await determineAgent()
  if (isAgent && interactive) {
    console.log(
      '\nTo create in one go, run: create-vite <DIRECTORY> --no-interactive --template <TEMPLATE>\n',
    )
  }

  // const pkgInfo = pkgFromUserAgent(process.env.npm_config_user_agent)
  // const cancel = () => prompts.cancel('Operation cancelled')

  // 1、Get project name and target dir
  let targetDir = await getTargetDirName(argv, argTargetDir)

  if(!targetDir) return

  console.log('target dir -> ', targetDir)

  // 2、check directory
  await ensureEmptyDir(targetDir, argv)

  // 3、Get package name
  let packageName = path.basename(path.resolve(targetDir!))
  if (!isValidPackageName(packageName)) {
    if (interactive) {
      const packageNameResult = await prompts.text({
        message: 'Package name:',
        defaultValue: toValidPackageName(packageName),
        placeholder: toValidPackageName(packageName),
        validate: (dir) => {
          if (dir && !isValidPackageName(dir))
            return 'Invalid package.json name'
        },
      })
      if (prompts.isCancel(packageNameResult)) return promptsCancel()
      packageName = packageNameResult
    } else {
      packageName = toValidPackageName(packageName)
    }
  }

  // 4、choose a framework
  let template = argTemplate
  // let hasInvalidArgTemplate = false
  if (!template) {
    if (interactive) {
      const framework = await prompts.select({
        message: 'select a framework:',
        options: FRAMEWORKS.map((framework) => {
          const frameworkColor = framework.color
          return {
            label: frameworkColor(framework.display || framework.name),
            value: framework,
          }
        }),
      })
      if (prompts.isCancel(framework)) return promptsCancel()
    } else {
      template = 'common'
    }
  }
}

function formatTargetDir(targetDir: string) {
  return targetDir
    .trim()
    .replace(/[<>:"\\|?*]/g, '')
    .replace(/\/+$/g, '')
}

// interface PkgInfo {
//   name: string
//   version: string
// }

// function pkgFromUserAgent(userAgent: string | undefined): PkgInfo | undefined {
//   if (!userAgent) return undefined
//   const pkgSpec = userAgent.split(' ')[0]
//   const pkgSpecArr = pkgSpec.split('/')
//   return {
//     name: pkgSpecArr[0],
//     version: pkgSpecArr[1]
//   }
// }


function isValidPackageName(projectName: string) {
  return /^(?:@[a-z\d\-*~][a-z\d\-*._~]*\/)?[a-z\d\-~][a-z\d\-._~]*$/.test(
    projectName,
  )
}

function toValidPackageName(projectName: string) {
  return projectName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/^[._]/, '')
    .replace(/[^a-z\d\-~]+/g, '-')
}

init().catch((e) => {
  console.error(e)
})
