'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoPropostaSchema extends Schema {
    up() {
        this.create('tb_acao_proposta', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('id_tipo').notNullable()
            table.string('ds_proposta').notNullable()
            table.boolean('ic_aceitar_emenda').notNullable()
            table.string('ds_alteracao').nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_proposta')
    }
}

module.exports = TbAcaoPropostaSchema
