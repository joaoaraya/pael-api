'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoAssinaturasSchema extends Schema {
    up() {
        this.create('tb_acao_assinaturas', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('id_cim', 6).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_assinaturas')
    }
}

module.exports = TbAcaoAssinaturasSchema
