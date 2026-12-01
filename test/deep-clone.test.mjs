import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { deepClone } from '../deep-clone.mjs'

test('копирует вложенные объекты и массивы независимо от оригинала', () => {
  const source = { users: [{ name: 'Маша', roles: ['editor'] }] }
  const copy = deepClone(source)

  assert.deepEqual(copy, source)
  assert.notEqual(copy, source)
  assert.notEqual(copy.users, source.users)

  copy.users[0].roles.push('admin')
  source.users[0].name = 'Саша'
  assert.deepEqual(source.users[0].roles, ['editor'])
  assert.equal(copy.users[0].name, 'Маша')
})

test('возвращает исходные примитивные значения', () => {
  const values = [null, undefined, true, false, 42, NaN, -0, Infinity, '', 'дом', 10n, Symbol('id')]

  for (const value of values) {
    assert.equal(deepClone(value), value)
  }
})

test('сохраняет функцию, замыкание и свойства с ключами Symbol', () => {
  const key = Symbol('data')
  const name = 'Маша'
  const greet = () => `Привет, ${name}!`
  const source = { greet, id: Symbol('id'), [key]: { active: true } }
  const copy = deepClone(source)

  assert.equal(copy.greet, greet)
  assert.equal(copy.greet(), 'Привет, Маша!')
  assert.equal(deepClone(greet), greet)
  assert.equal(copy.id, source.id)
  assert.deepEqual(copy[key], source[key])
  assert.notEqual(copy[key], source[key])
})

test('сохраняет циклы и ссылки на один объект из разных свойств', () => {
  const child = {}
  const source = { child, list: [child] }
  source.self = source
  child.parent = source

  const copy = deepClone(source)

  assert.notEqual(copy.child, child)
  assert.equal(copy.self, copy)
  assert.equal(copy.child.parent, copy)
  assert.equal(copy.list[0], copy.child)
})

test('копирует Date, включая некорректную дату', () => {
  const source = new Date('2024-06-15T12:00:00Z')
  const copy = deepClone(source)

  assert.notEqual(copy, source)
  assert.equal(copy.getTime(), source.getTime())
  copy.setUTCFullYear(2030)
  assert.equal(source.getUTCFullYear(), 2024)

  const invalidDate = new Date(NaN)
  const invalidCopy = deepClone(invalidDate)
  assert.notEqual(invalidCopy, invalidDate)
  assert.equal(invalidCopy.getTime(), NaN)
})

test('копирует ключи и значения Map, элементы Set и ссылки между ними', () => {
  const key = { id: 1 }
  const item = { score: 2 }
  const map = new Map([[key, item], ['self', null]])
  const set = new Set([item])
  map.set('self', map)
  set.add(set)
  const copy = deepClone({ key, map, set })

  assert.notEqual(copy.map, map)
  assert.notEqual(copy.set, set)
  assert.notEqual(copy.key, key)
  assert.deepEqual(Array.from(copy.map.keys()), [copy.key, 'self'])
  assert.equal(copy.map.has(key), false)
  assert.equal(copy.map.get('self'), copy.map)

  const copyItem = copy.map.get(copy.key)
  assert.notEqual(copyItem, item)
  assert.deepEqual(Array.from(copy.set), [copyItem, copy.set])
  assert.equal(copy.set.has(copyItem), true)
  assert.equal(copy.set.has(copy.set), true)
  copyItem.score = 3
  assert.equal(item.score, 2)
})

test('сохраняет прототипы класса и объекта без прототипа', () => {
  class User {
    constructor(name) {
      this.name = name
    }

    greet() {
      return `Привет, ${this.name}!`
    }
  }

  const user = new User('Маша')
  const source = Object.create(null)
  source.user = user
  const copy = deepClone(source)

  assert.equal(Object.getPrototypeOf(copy), null)
  assert.equal(Object.getPrototypeOf(copy.user), User.prototype)
  assert.notEqual(copy.user, user)
  copy.user.name = 'Саша'
  assert.equal(copy.user.greet(), 'Привет, Саша!')
  assert.equal(user.name, 'Маша')
})

test('копирует разреженный массив и скрытые свойства, сохраняя ограничения', () => {
  const source = new Array(4)
  source[1] = { score: 2 }
  const getter = () => {
    throw new Error('Геттер не должен вызваться при копировании')
  }
  Object.defineProperties(source, {
    hidden: { value: source[1] },
    calculated: { get: getter },
  })
  Object.freeze(source)

  const copy = deepClone(source)

  assert.ok(Array.isArray(copy))
  assert.equal(copy.length, 4)
  assert.equal(0 in copy, false)
  assert.equal(3 in copy, false)
  assert.equal(Object.isFrozen(copy), true)
  assert.notEqual(copy[1], source[1])
  assert.deepEqual(Object.getOwnPropertyDescriptor(copy, 'hidden'), {
    value: copy[1], writable: false, enumerable: false, configurable: false,
  })
  assert.equal(copy.hidden, copy[1])
  assert.equal(Object.getOwnPropertyDescriptor(copy, 'calculated').get, getter)
})

test('сохраняет прототипы встроенных типов из другого контекста', () => {
  const source = runInNewContext('({ date: new Date(42), map: new Map([[1, 2]]), set: new Set([3]) })')
  const copy = deepClone(source)

  for (const key of Object.keys(source)) {
    assert.equal(Object.getPrototypeOf(copy[key]), Object.getPrototypeOf(source[key]))
    assert.notEqual(copy[key], source[key])
  }
  assert.equal(copy.date.getTime(), 42)
  assert.equal(copy.map.get(1), 2)
  assert.equal(copy.set.has(3), true)
})

test('копирует цепочку из 10 000 объектов', () => {
  let source = { end: true }
  const depth = 9999

  for (let index = 0; index < depth; index++) {
    source = { next: source }
  }

  let copy = deepClone(source)

  for (let index = 0; index < depth; index++) {
    assert.notEqual(copy, source)
    copy = copy.next
    source = source.next
  }

  assert.notEqual(copy, source)
  assert.deepEqual(copy, { end: true })
})
