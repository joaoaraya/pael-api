'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoRenunciaSchema extends Schema {
    up() {
        this.create('tb_acao_renuncia', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('ds_motivo').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_renuncia')
    }
}

module.exports = TbAcaoRenunciaSchema
