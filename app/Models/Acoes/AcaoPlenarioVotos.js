const Model = use('Model')

class AcaoPlenarioVotos extends Model {
    static get table() {
        return 'tb_acao_plenario_votos'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoPlenarioVotos
