'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbUserHistorySchema extends Schema {
    up() {
        this.create('tb_user_history', (table) => {
            table.increments('id')
            table.string('id_cim', 6).notNullable()
            table.string('nm_cargo', 50).notNullable()
            table.boolean('ic_cargo_atual').notNullable()
            table.date('dt_cargo_nomeacao').notNullable()
            table.date('dt_cargo_termino').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_user_history')
    }
}

module.exports = TbUserHistorySchema
