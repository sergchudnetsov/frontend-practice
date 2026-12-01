import { types } from 'node:util'

export function deepClone(value) {
  const copies = new WeakMap()
  const pending = []

  function copyValue(source) {
    if (source === null || typeof source !== 'object') {
      return source
    }

    if (copies.has(source)) {
      return copies.get(source)
    }

    const prototype = Object.getPrototypeOf(source)
    let copy

    if (Array.isArray(source)) {
      copy = []
    } else if (types.isDate(source)) {
      copy = new Date(Date.prototype.getTime.call(source))
    } else if (types.isMap(source)) {
      copy = new Map()
    } else if (types.isSet(source)) {
      copy = new Set()
    } else {
      copy = Object.create(prototype)
    }

    Object.setPrototypeOf(copy, prototype)
    // Запоминаем копию до обхода содержимого, чтобы сохранить циклы и общие ссылки.
    copies.set(source, copy)
    pending.push([source, copy])
    return copy
  }

  const result = copyValue(value)

  while (pending.length > 0) {
    const [source, copy] = pending.pop()

    if (types.isMap(source)) {
      Map.prototype.forEach.call(source, (item, key) => {
        Map.prototype.set.call(copy, copyValue(key), copyValue(item))
      })
    } else if (types.isSet(source)) {
      Set.prototype.forEach.call(source, (item) => {
        Set.prototype.add.call(copy, copyValue(item))
      })
    }

    for (const key of Reflect.ownKeys(source)) {
      const property = Object.getOwnPropertyDescriptor(source, key)
      if (Object.hasOwn(property, 'value')) {
        property.value = copyValue(property.value)
      }
      Object.defineProperty(copy, key, property)
    }

    if (!Object.isExtensible(source)) {
      Object.preventExtensions(copy)
    }
  }

  return result
}
