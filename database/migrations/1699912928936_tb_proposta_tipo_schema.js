'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbPropostaTipoSchema extends Schema {
    up() {
        this.create('tb_proposta_tipo', (table) => {
            table.string('id', 4).notNullable().unique()
            table.string('nm_tipo').notNullable()
            table.string('ds_tipo').notNullable()
            table.string('ds_lei').notNullable()
            table.integer('nr_assinaturas_necessarias').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_proposta_tipo')
    }
}

module.exports = TbPropostaTipoSchema
