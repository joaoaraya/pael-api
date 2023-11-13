'use strict'

const Model = use('Model')
//const Hash = use('Hash')

class User extends Model {
    static get table() {
        return 'tb_user'; // Nome da tabela do banco de dados
    }

    static boot() {
        super.boot()

        /*
        Esse hook criptografa o dado na hora de salvar no banco de dados
        this.addHook('beforeSave', async (userInstance) => {
            if (userInstance.dirty.ds_password) {
                userInstance.ds_password = await Hash.make(userInstance.ds_password)
            }
        })
        */
    }

    /*static get hidden() {
        // Oculta a informação em uma request get
        return ['ds_password'] // Ocultar a senha na saída
    }*/

    tokens() {
        return this.hasMany('App/Models/Token')
    }
}

module.exports = User
