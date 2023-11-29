'use strict';

const Route = use('Route');

Route.post("user/login", "AuthController.login"); // Logar usuario
Route.post("user/register", "AuthController.register"); // Cadastrar usuario

Route.get("userdata/picture/:size/cim=:id_cim", "UserDataPictureController.show"); // Mostrar foto de perfil

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {
    Route.get("userdata", "UserDataController.index"); // Mostrar dados de todos usuarios
    Route.post("userdata", "UserDataController.store"); // Criar dados para usuarios

    Route.get("userdata/cargos", "UserDataCargoController.index"); // Mostrar todos cargos
    Route.post("userdata/cargo/cim=:id_cim", "UserDataCargoController.store"); // Atribuir novo cargo
    Route.put("userdata/cargo/end/cim=:id_cim", "UserDataCargoController.end"); // Finalizar um cargo
    Route.put("userdata/cargo/presidente/cim=:id_cim", "UserDataCargoController.changePresidente"); // Atribuir cargo de Presidente para outro usuario

    Route.get("userdata/cim=:id_cim", "UserDataController.show"); // Ver dados específicos de usuarios
    Route.put("userdata/cim=:id_cim", "UserDataController.update"); // Atualizar dados específicos de usuarios
    Route.put("userdata/picture/cim=:id_cim", "UserDataPictureController.upload"); // Atualizar foto de perfil

    Route.get("comissao", "ComissaoController.index"); // Mostrar todas comissões
    Route.get("comissao/id=:id_comissao", "ComissaoController.show"); // Mostrar dados de uma comissão
    Route.put("comissao/id=:id_comissao", "ComissaoController.update"); // Atualizar comissão
    Route.post("comissao", "ComissaoController.store"); // Criar comissão
    Route.post("comissao/id=:id_comissao", "ComissaoController.addUser"); // Adicionar membros
}).middleware(['auth']);

Route.get('/', () => ({ status: "online" }))

/* Testes */
//Route.post("user/register/many", "AuthController.registerMany"); // Cadastrar muitos usuarios