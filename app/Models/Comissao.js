const Model = use('Model')

class Comissao extends Model {
    static get table() {
        return 'tb_comissao'; // Nome da tabela do banco de dados
    }

}

module.exports = Comissao
