'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoEmendasDePropostasSchema extends Schema {
    up() {
        this.create('tb_acao_emendas_de_propostas', (table) => {
            table.increments('id')
            table.string('id_acao_da_proposta').notNullable()
            table.string('id_acao_da_emenda').notNullable().unique()
            table.boolean('ic_ativo').notNullable()
            table.string('ds_status_final', 32).nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_emendas_de_propostas')
    }
}

module.exports = TbAcaoEmendasDePropostasSchema
