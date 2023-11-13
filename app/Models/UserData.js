const Model = use('Model')

class UserData extends Model {
    static get table() {
        return 'tb_user_data'; // Nome da tabela do banco de dados
    }

}

module.exports = UserData
