'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoComissoesEncaminhadasSchema extends Schema {
    up() {
        this.create('tb_acao_comissoes_encaminhadas', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('id_comissao', 6).notNullable()
            table.string('ds_parecer', 32).nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_comissoes_encaminhadas')
    }
}

module.exports = TbAcaoComissoesEncaminhadasSchema
