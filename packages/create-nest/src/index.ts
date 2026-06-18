import util from 'node:util'

const {
  blue
} = createColors()

type FrameWork = {

}

const FrameWorks = [
  {

  }
]

type ColorFunc = (str: string) => string

type ColorName = Exclude<Parameters<typeof util.styleText>[0], any[]>

function createColors() {
  return new Proxy({} as Record<ColorName, ColorFunc>, {
    get(_, prop: ColorName) {
      return (str: string) => util.styleText(prop, str)
    }
  })
}
