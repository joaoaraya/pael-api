'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoEmendaSchema extends Schema {
    up() {
        this.create('tb_acao_emenda', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('id_acao_da_proposta').notNullable()
            table.string('id_tipo').notNullable()
            table.string('ds_artigo').notNullable()
            table.string('ds_proposta').notNullable()
            table.string('ds_justificativa').notNullable()
            table.string('ds_alteracao').nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_emenda')
    }
}

module.exports = TbAcaoEmendaSchema
