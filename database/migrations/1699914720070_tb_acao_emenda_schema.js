'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoEmendaSchema extends Schema {
    up() {
        this.create('tb_acao_emenda', (table) => {
            table.increments('id')
            table.uuid('id_acao').notNullable()
            table.uuid('id_acao_da_proposta').notNullable()
            table.text('nm_tipo').notNullable()
            table.text('ds_artigo').notNullable()
            table.text('ds_proposta').notNullable()
            table.text('ds_justificativa').notNullable()
            table.text('ds_alteracao').nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_emenda')
    }
}

module.exports = TbAcaoEmendaSchema
