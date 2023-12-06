'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoSchema extends Schema {
    up() {
        this.create('tb_acao', (table) => {
            table.uuid('id').primary()
            table.boolean('ic_ativo').notNullable()
            table.string('nm_tipo', 32).notNullable()
            table.string('ds_status_atual', 32).notNullable()
            table.string('ds_status_final', 32).nullable()
            table.string('id_cim_autor', 6).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao')
    }
}

module.exports = TbAcaoSchema
