import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

function rule(selector) {
  const start = source.indexOf(`\n${selector} {`)
  assert.notEqual(start, -1, `missing base rule for ${selector}`)
  const open = source.indexOf('{', start)
  const close = source.indexOf('}', open)
  return source.slice(open + 1, close)
}

function declaration(body, property) {
  return body.match(new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`))?.[1].trim()
}

const hasOpaqueFallback = value => /var\(--dsh-tasks-paper, var\(--dsw-alias-bg-layer-1, var\(--dsw-alias-bg-base\)\)\)/.test(value)

test('primary task buttons use the host inverse label token when wallpaper clears bg-base', () => {
  const color = declaration(rule('.dsh-tasks-primary'), 'color')
  assert.match(color, /^var\(--dsw-alias-label-primary-foreground, /)
  assert.notEqual(color, 'var(--dsw-alias-bg-base)')
})

test('task dialogs, menus, and drag previews keep an opaque paper surface', () => {
  for (const selector of ['.dsh-tasks-dialog', '.dsh-tasks-menu', '.dsh-tasks-drag-preview']) {
    const background = declaration(rule(selector), 'background')
    assert.ok(hasOpaqueFallback(background), `${selector} should prefer the paper/layer surface over transparent bg-base`)
  }
})

test('paper select popovers keep an opaque surface when shown in the top layer', () => {
  const background = declaration(rule('.dsh-tasks-root .dsh-tasks-select-list'), 'background')
  assert.ok(hasOpaqueFallback(background), 'select list should not depend on the wallpaper-cleared bg-base token')
})

test('paper surfaces default to theme-stable static colors and the follow-theme preference stays opt-in', () => {
  const light = '--dsh-tasks-surface: var(--dsw-static-neutral-bluish-00, var(--dsw-alias-bg-layer-1));'
  const dark = 'body[data-ds-dark-theme] .dsh-tasks-root {\n  --dsh-tasks-surface: var(--dsw-static-neutral-bluish-875, var(--dsw-alias-bg-layer-1));\n}'
  const theme = '.dsh-tasks-root[data-surface="theme"],\nbody[data-ds-dark-theme] .dsh-tasks-root[data-surface="theme"] {\n  --dsh-tasks-surface: var(--dsw-alias-bg-layer-1);\n}'
  assert.ok(source.includes(light))
  assert.ok(source.includes(dark))
  assert.ok(source.includes(theme))
  assert.ok(source.includes('--dsh-tasks-paper: var(--dsh-tasks-surface);'))
  assert.ok(source.includes('--dsh-tasks-paper: var(--dsh-paper-paper);'))
  assert.ok(!source.includes('--dsh-tasks-paper: var(--dsw-alias-bg-layer-1);'))
})

test('surface setting options stay in a stable stacked layout when the recommended badge changes', () => {
  const head = rule('.dsh-tasks-surface-head')
  assert.equal(declaration(head, 'flex-direction'), 'column')
  assert.equal(declaration(head, 'flex-wrap'), undefined)
  assert.equal(declaration(head, 'align-items'), 'flex-start')
})
