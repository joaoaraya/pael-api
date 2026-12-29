'use strict'

const UNSAFE_KEYS = ['__proto__', 'constructor', 'prototype']
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * Mesma API de toggle-array@1.0.1: inverte `prop` no elemento `idx` e coloca
 * o valor anterior em todos os outros.
 */
function toggle (arr, prop, idx) {
  if (UNSAFE_KEYS.includes(String(prop))) {
    throw new TypeError(`toggle-array: invalid property "${String(prop)}"`)
  }

  const current = Number.isInteger(idx) && isObject(arr[idx]) ? arr[idx][prop] : false
  arr.forEach((item, i) => {
    if (isObject(item)) item[prop] = i === idx ? !current : !!current
  })
  return arr
}

function force (arr, prop, idx, initial) {
  if (!UNSAFE_KEYS.includes(String(prop)) && Number.isInteger(idx) && isObject(arr[idx])) {
    arr[idx][prop] = initial
  }
  return toggle(arr, prop, idx)
}

toggle.enable = (arr, prop, idx) => force(arr, prop, idx, false)
toggle.disable = (arr, prop, idx) => force(arr, prop, idx, true)

module.exports = toggle
