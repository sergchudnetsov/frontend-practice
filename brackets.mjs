const pairs = { '(': ')', '[': ']', '{': '}' }

export function isValidBrackets(text) {
  if (typeof text !== 'string') {
    return false
  }

  const stack = []

  for (const char of text) {
    if (Object.hasOwn(pairs, char)) {
      stack.push(pairs[char])
    } else if (stack.pop() !== char) {
      return false
    }
  }

  return stack.length === 0
}
