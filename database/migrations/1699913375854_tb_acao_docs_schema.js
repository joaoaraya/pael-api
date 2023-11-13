'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbAcaoDocsSchema extends Schema {
    up() {
        this.create('tb_acao_docs', (table) => {
            table.increments('id')
            table.string('id_acao').notNullable()
            table.string('nm_doc', 64).notNullable()
            table.string('ds_doc').nullable()
            table.string('nm_doc_file', 64).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_acao_docs')
    }
}

module.exports = TbAcaoDocsSchema
