'use strict'

/**
 * O @adonisjs/framework 4 só usa `useragent.is(ua).safari` e `.mobile_safari`.
 * O pacote original (sem manutenção) tem ReDoS nas expressões regulares; aqui
 * não há expressão regular nenhuma.
 */
exports.is = function (header) {
  const ua = String(header || '').toLowerCase()
  const safari = ua.includes('webkit') && !ua.includes('chrome') && ua.includes('safari')

  return {
    safari,
    mobile_safari: safari && ua.includes('mobile') && ua.includes('apple')
  }
}
