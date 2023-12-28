'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbPublicDocSchema extends Schema {
    up() {
        this.create('tb_public_doc', (table) => {
            table.increments('id')
            table.string('nm_doc', 64).notNullable()
            table.string('nm_doc_file', 64).notNullable()
            table.string('id_cim_autor', 6).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_public_doc')
    }
}

module.exports = TbPublicDocSchema
