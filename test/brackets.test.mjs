import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidBrackets } from '../brackets.mjs'

test('принимает пустую строку', () => {
  assert.equal(isValidBrackets(''), true)
})

test('принимает соседние и вложенные пары', () => {
  for (const text of ['()', '()[]{}', '{[]}', '([{}])', '({}[])']) {
    assert.equal(isValidBrackets(text), true, text)
  }
})

test('отклоняет разные типы и пересекающиеся пары', () => {
  for (const text of ['(]', '([)]', '{[}]']) {
    assert.equal(isValidBrackets(text), false, text)
  }
})

test('отклоняет лишние открывающие и закрывающие скобки', () => {
  for (const text of ['(', ']', '(()', '())', ')(', '[[[']) {
    assert.equal(isValidBrackets(text), false, text)
  }
})

test('отклоняет другие символы и значения, переданные вместо строки', () => {
  for (const value of ['(a)', '() ', '<>', '🙂', null, undefined, 42, ['(', ')']]) {
    assert.equal(isValidBrackets(value), false)
  }
})

test('обрабатывает строки из 10 000 символов', () => {
  const nested = '['.repeat(5000) + ']'.repeat(5000)
  const mismatch = '['.repeat(5000) + ']'.repeat(4999) + ')'

  assert.equal(isValidBrackets(nested), true)
  assert.equal(isValidBrackets('()'.repeat(5000)), true)
  assert.equal(isValidBrackets(mismatch), false)
  assert.equal(isValidBrackets('('.repeat(10_000)), false)
})
