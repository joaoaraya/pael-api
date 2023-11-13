'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoLicencaSchema extends Schema {
    up() {
        this.create('tb_acao_licenca', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('ds_motivo').notNullable()
            table.integer('nr_dias_afastamento').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_licenca')
    }
}

module.exports = TbAcaoLicencaSchema
