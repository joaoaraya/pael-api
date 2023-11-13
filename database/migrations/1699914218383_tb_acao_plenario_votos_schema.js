'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoPlenarioVotosSchema extends Schema {
    up() {
        this.create('tb_acao_plenario_votos', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable().unique()
            table.integer('nr_votos_a_favor').notNullable()
            table.integer('nr_votos_contra').notNullable()
            table.integer('nr_votos_abstencao').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_plenario_votos')
    }
}

module.exports = TbAcaoPlenarioVotosSchema
