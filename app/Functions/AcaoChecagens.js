'use strict';

const Acao = use('App/Models/Acoes/Acao');
const AcaoProposta = use('App/Models/Acoes/AcaoProposta');
const AcaoEmenda = use('App/Models/Acoes/AcaoEmenda');
const AcaoPropostaTipo = use('App/Models/Acoes/AcaoPropostaTipo');
const AcaoAssinaturas = use('App/Models/Acoes/AcaoAssinaturas');
const AcaoComissoesEncaminhadas = use('App/Models/Acoes/AcaoComissoesEncaminhadas');

// A ação tem o mínimo de assinaturas? 
async function checarAssinaturasNecessarias(acao) {
    let assinaturas = 0;

    const acaoAssinaturas = await AcaoAssinaturas.query().where("id_acao", acao.id).fetch();

    if (acaoAssinaturas) {
        await Promise.all(acaoAssinaturas.toJSON().map(() => {
            assinaturas++
        }));
    }

    const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
    const acaoPropostaTipo = await AcaoPropostaTipo.query().where("nm_tipo", acaoProposta.nm_tipo).first();
    const assinaturasNecessarias = acaoPropostaTipo.nr_assinaturas_necessarias;

    if (assinaturas < assinaturasNecessarias) {
        return false;
    }

    return true;
}

// Todas comissões encaminhadas da ação deram seu parecer? 
async function checarPareceresNecessarios(acao) {
    let pareceres = 0;
    let todasComissoesEncaminhadas = 0;

    const comissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();

    if (comissoesEncaminhadas) {
        await Promise.all(comissoesEncaminhadas.toJSON().map((comissaoEncaminhada) => {
            if (comissaoEncaminhada.ds_parecer !== "") {
                pareceres++;
            }
            todasComissoesEncaminhadas++;
        }));
    }

    if (pareceres < todasComissoesEncaminhadas) {
        return false;
    }

    return true;
}

// Existem emendas pendentes dessa ação?
async function checarEmendasPendentes(acao) {
    let emendasPendentes = 0;

    const emendas = await AcaoEmenda.query().select("id_acao").where("id_acao_da_proposta", acao.id).fetch();

    if (emendas) {
        await Promise.all(emendas.toJSON().map(async (emenda) => {
            const acao = await Acao.query().select("ic_ativo").where("id", emenda.id_acao).first();

            if (acao.ic_ativo) {
                emendasPendentes++;
            }
        }));
    }

    if (emendasPendentes === 0) {
        return false;
    }

    return true;
}

module.exports = { checarAssinaturasNecessarias, checarPareceresNecessarios, checarEmendasPendentes }