const Model = use('Model')

class AcaoAssinaturas extends Model {
    static get table() {
        return 'tb_acao_assinaturas'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoAssinaturas
