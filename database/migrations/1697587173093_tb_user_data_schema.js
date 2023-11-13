'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbUserDataSchema extends Schema {
    up() {
        this.create('tb_user_data', (table) => {
            table.increments('id')
            table.string('id_cim', 6).notNullable().unique()
            table.string('nm_pessoa', 64).notNullable()
            table.boolean('ic_ativo').notNullable()
            table.string('ds_situacao', 64).notNullable()
            table.string('id_loja', 10).notNullable()
            table.string('nm_loja', 64).notNullable()
            table.string('nr_cpf', 11).nullable()
            table.string('ds_email', 255).nullable()
            table.string('nr_celular', 15).nullable()
            table.string('nm_cargo', 50).nullable()
            table.date('dt_cargo_nomeacao').nullable()
            table.string('id_cim_suplente', 6).notNullable()
            table.string('nm_suplente', 64).notNullable()
            table.string('ds_foto_url', 255).nullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_user_data')
    }
}

module.exports = TbUserDataSchema
