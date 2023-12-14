const Model = use('Model')

class AcaoRenuncia extends Model {
    static get table() {
        return 'tb_acao_renuncia'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoRenuncia
