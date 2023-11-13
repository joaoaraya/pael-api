'use strict'

/** @type {import('@adonisjs/lucid/src/Schema')} */
const Schema = use('Schema')

class TbUserLoginSchema extends Schema {
    up() {
        this.create('tb_user', (table) => {
            table.increments('id')
            table.string('id_cim', 6).notNullable().unique()
            table.string('ds_password', 64).notNullable()
            table.timestamps()
        })
    }

    down() {
        this.drop('tb_user')
    }
}

module.exports = TbUserLoginSchema
