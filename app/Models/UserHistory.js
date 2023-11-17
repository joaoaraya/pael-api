const Model = use('Model')

class UserHistory extends Model {
    static get table() {
        return 'tb_user_history'; // Nome da tabela do banco de dados
    }

}

module.exports = UserHistory
