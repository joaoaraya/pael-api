'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbEmendaTipoSchema extends Schema {
    up() {
        this.create('tb_emenda_tipo', (table) => {
            table.string('id', 4).notNullable().unique()
            table.text('nm_tipo').notNullable()
            table.text('ds_tipo').notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_emenda_tipo')
    }
}

module.exports = TbEmendaTipoSchema
