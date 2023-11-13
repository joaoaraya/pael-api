'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbComissaoSchema extends Schema {
    up() {
        this.create('tb_comissao', (table) => {
            table.increments('id')
            table.boolean('ic_ativo').notNullable()
            table.string('nm_comissao', 64).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_comissao')
    }
}

module.exports = TbComissaoSchema
