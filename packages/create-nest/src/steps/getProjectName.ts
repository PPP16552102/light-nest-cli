import * as prompts from '@clack/prompts'
import { ArgvParams, promptsCancel } from '../index'
const DefaultTargetDir = 'light-nest-project'

export async function getTargetDirName(
  argv: ArgvParams,
  targetDir?: string,
) {
  const { interactive = process.stdin.isTTY } = argv

  if (!targetDir) {
    if (interactive) {
      const projectName = await prompts.text({
        message: 'Project name:',
        defaultValue: DefaultTargetDir,
        placeholder: DefaultTargetDir,
        validate: (val) => {
          return !val || formatTargetDir(val).length > 0
            ? undefined
            : 'Invalid project name'
        },
      })
      if (prompts.isCancel(projectName)) return promptsCancel()
      return formatTargetDir(projectName)
    } else {
      return DefaultTargetDir
    }
  }
}

function formatTargetDir(targetDir: string) {
  return targetDir
    .trim()
    .replace(/[<>:"\\|?*]/g, '')
    .replace(/\/+$/g, '')
}
