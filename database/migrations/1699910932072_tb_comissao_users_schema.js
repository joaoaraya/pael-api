'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbComissaoUsersSchema extends Schema {
    up() {
        this.create('tb_comissao_users', (table) => {
            table.increments('id')
            table.string('id_comissao', 6).notNullable()
            table.string('id_cim', 6).notNullable()
            table.boolean('ic_presidente').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_comissao_users')
    }
}

module.exports = TbComissaoUsersSchema
