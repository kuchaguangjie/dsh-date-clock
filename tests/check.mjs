import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const source = readFileSync(join(root, 'client.js'), 'utf8')

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`ok ${passed} - ${name}`)
}

function fakeReact() {
  return {
    createElement(type, props, ...children) {
      const normalized = children.length === 0 ? undefined : children.length === 1 ? children[0] : children
      return { type, props: { ...(props ?? {}), children: normalized } }
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect(effect) {
      const cleanup = effect()
      if (typeof cleanup === 'function') this.cleanups.push(cleanup)
    },
    cleanups: [],
  }
}

function loadPlugin(DateImpl = Date) {
  let registration
  const timer = { cleared: 0 }
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) { registration = value },
      },
    },
    console,
    Intl,
    Date: DateImpl,
    setInterval: () => 1,
    clearInterval: () => { timer.cleared += 1 },
  }
  vm.createContext(sandbox)
  vm.runInContext(source, sandbox, { filename: 'client.js' })
  assert.ok(registration, 'client module registered itself')
  const React = fakeReact()
  const plugin = registration.factory(id => {
    if (id === 'react') return React
    throw new Error(`unexpected require: ${id}`)
  })
  return { registration, plugin, React, timer }
}

function applyFake(plugin) {
  let locale
  let slot
  const effectLabels = []
  const ctx = {
    effect(fn, label) {
      effectLabels.push(label)
      return fn()
    },
    locale: {
      register(ns, dictionaries) {
        locale = { ns, dictionaries }
        return () => {}
      },
    },
    slots: {
      inject(name, callback) {
        assert.equal(name, 'conversation.session.header.utilities')
        return callback()
      },
      register(options, component) {
        slot = { options, component }
        return () => {}
      },
    },
  }
  plugin.apply(ctx)
  return { locale, slot, effectLabels }
}

function translator(dict) {
  return (key, vars = {}) => {
    const template = dict[key] ?? key
    return template.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''))
  }
}

function textOf(node) {
  if (node === null || node === undefined || node === false || node === true) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('\n')
  if (typeof node === 'object' && node.props !== undefined) return textOf(node.props.children)
  return ''
}

function fixedDateClass(y, m, d, hh = 12, mm = 0, ss = 0) {
  return class extends Date {
    constructor(...args) {
      super(...(args.length === 0 ? [y, m - 1, d, hh, mm, ss] : args))
    }
  }
}

const normal = loadPlugin()
const normalApplied = applyFake(normal.plugin)

check('manifest declares the bundle and client export', () => {
  assert.equal(pkg.name, '@local/dsh-date-clock')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.equal(pkg.dsh.client.immediately, true)
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'))
  for (const entry of ['index.js', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg']) {
    assert.ok(pkg.files.includes(entry), `files includes ${entry}`)
  }
})

check('bundle patch inserts the plugin row', () => {
  const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
  assert.match(patch, /id:\s*date-clock/)
  assert.match(patch, /name:\s*'@local\/dsh-date-clock'/)
})

check('locale metadata and icon exist and parse', () => {
  for (const locale of ['zh', 'en']) {
    const meta = JSON.parse(readFileSync(join(root, `locale/${locale}.json`), 'utf8')).meta
    assert.ok(typeof meta.title === 'string' && meta.title.length > 0)
    assert.ok(typeof meta.description === 'string' && meta.description.length > 0)
  }
  const icon = readFileSync(join(root, 'icon.svg'), 'utf8')
  assert.match(icon, /^<svg /)
  assert.match(icon, /viewBox="0 0 36 36"/)
  assert.ok(readFileSync(join(root, 'README.md'), 'utf8').includes('日期时钟'))
})

check('client module id matches the package name', () => {
  assert.equal(normal.registration.id, pkg.name)
})

check('apply registers the date-clock dictionaries and session-header utility row', () => {
  assert.equal(normalApplied.locale.ns, 'date-clock')
  assert.deepEqual(
    Object.keys(normalApplied.locale.dictionaries.zh).sort(),
    Object.keys(normalApplied.locale.dictionaries.en).sort(),
  )
  assert.equal(normalApplied.slot.options.name, 'conversation.session.header.utilities')
  assert.equal(normalApplied.slot.options.id, 'date-clock')
  assert.equal(normalApplied.slot.options.order, 100)
  assert.equal(normalApplied.slot.options.locale, 'date-clock')
  assert.equal(typeof normalApplied.slot.component, 'function')
  assert.ok(normalApplied.effectLabels.includes('date-clock: dictionaries'))
})

const { holidayOn } = normal.plugin.internals
const on = (y, m, d) => holidayOn(new Date(y, m - 1, d, 12))

check('official 2025-2027 schedules resolve named holidays', () => {
  assert.equal(on(2025, 1, 1), 'newYear')
  assert.equal(on(2025, 1, 28), 'springFestivalEve')
  assert.equal(on(2025, 1, 29), 'springFestival')
  assert.equal(on(2025, 2, 4), 'springFestival')
  assert.equal(on(2025, 2, 5), null)
  assert.equal(on(2025, 5, 31), 'dragonBoat')
  assert.equal(on(2025, 10, 1), 'nationalDayMidAutumn')
  assert.equal(on(2025, 10, 8), 'nationalDayMidAutumn')
  assert.equal(on(2025, 10, 9), null)

  assert.equal(on(2026, 2, 15), 'springFestival')
  assert.equal(on(2026, 2, 16), 'springFestivalEve')
  assert.equal(on(2026, 2, 17), 'springFestival')
  assert.equal(on(2026, 2, 23), 'springFestival')
  assert.equal(on(2026, 2, 24), null)
  assert.equal(on(2026, 4, 6), 'qingming')
  assert.equal(on(2026, 6, 19), 'dragonBoat')
  assert.equal(on(2026, 9, 25), 'midAutumn')
  assert.equal(on(2026, 12, 15), null)

  assert.equal(on(2027, 2, 5), 'springFestivalEve')
  assert.equal(on(2027, 2, 13), 'springFestival')
  assert.equal(on(2027, 2, 14), null)
  assert.equal(on(2027, 6, 9), 'dragonBoat')
  assert.equal(on(2027, 6, 10), null)
  assert.equal(on(2027, 9, 15), 'midAutumn')
})

check('later years fall back to statutory festival rules', () => {
  assert.equal(on(2028, 1, 1), 'newYear')
  assert.equal(on(2028, 1, 25), 'springFestivalEve')
  assert.equal(on(2028, 1, 26), 'springFestival')
  assert.equal(on(2028, 1, 28), 'springFestival')
  assert.equal(on(2028, 1, 29), null)
  assert.equal(on(2028, 4, 4), 'qingming')
  assert.equal(on(2028, 5, 1), 'laborDay')
  assert.equal(on(2028, 5, 2), 'laborDay')
  assert.equal(on(2028, 5, 3), null)
  assert.equal(on(2028, 5, 28), 'dragonBoat')
  assert.equal(on(2028, 10, 3), 'nationalDayMidAutumn')
  assert.equal(on(2029, 9, 22), 'midAutumn')
  assert.equal(on(2028, 10, 1), 'nationalDay')
  assert.equal(on(2031, 10, 1), 'nationalDayMidAutumn')
  assert.equal(on(2028, 3, 1), null)
})

check('Chinese rendering shows date, weekday, time, and holiday', () => {
  const fixed = loadPlugin(fixedDateClass(2026, 12, 15, 20, 19, 8))
  const applied = applyFake(fixed.plugin)
  const t = translator(applied.locale.dictionaries.zh)
  const tree = applied.slot.component({ t })
  const text = textOf(tree)
  assert.match(text, /12月15日 周二/)
  assert.match(text, /20:19:08/)
  assert.doesNotMatch(text, /节假日|元旦|春节|国庆节/)
  assert.equal(tree.props['data-date-clock'], '')
  assert.equal(tree.props['data-date-clock-holiday'], undefined)
  assert.ok(fixed.React.cleanups.length > 0)
  for (const cleanup of fixed.React.cleanups) cleanup()
  assert.ok(fixed.timer.cleared > 0)
})

check('holiday rendering adds the localized holiday pill', () => {
  const fixed = loadPlugin(fixedDateClass(2026, 10, 1, 8, 0, 0))
  const applied = applyFake(fixed.plugin)
  const tree = applied.slot.component({ t: translator(applied.locale.dictionaries.zh) })
  const text = textOf(tree)
  assert.match(text, /10月1日 周四/)
  assert.match(text, /08:00:00/)
  assert.match(text, /国庆节/)
  assert.equal(tree.props['data-date-clock-holiday'], 'nationalDay')
})

check('English rendering uses localized date and holiday names', () => {
  const fixed = loadPlugin(fixedDateClass(2026, 10, 1, 8, 0, 0))
  const applied = applyFake(fixed.plugin)
  const tree = applied.slot.component({ t: translator(applied.locale.dictionaries.en) })
  const text = textOf(tree)
  assert.match(text, /Oct 1 Thu/)
  assert.match(text, /National Day/)
})

console.log(`\n${passed} checks passed`)
