'use strict';

const Route = use('Route');

/* Testes */
Route.post("register", "AuthController.register"); // Cadastrar user
Route.post("registerMulti", "AuthController.multiRegister"); // Cadastrar muitos users

Route.post("login", "AuthController.login");

Route.get("userdata/picture/:size/cim=:id_cim", "UserDataPictureController.show"); // Mostrar foto de perfil

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {
    Route.get("comissao", "ComissaoController.index"); // Mostrar todas comissões

    Route.post("userdata/cargo/cim=:id_cim", "UserDataCargoController.store"); // Atribuir novo cargo
    Route.put("userdata/cargo/end/cim=:id_cim", "UserDataCargoController.end"); // Remover cargo (atualiza o dado)
    Route.put("userdata/cargo/presidente/cim=:id_cim", "UserDataCargoController.changePresidente"); // Atribuir cargo de Presidente para outro usuario

    Route.get("userdata/cargos", "UserDataCargoController.index"); // Mostrar todos cargos

    Route.get("userdata", "UserDataController.index"); // Mostrar dados de todos usuarios
    Route.post("userdata", "UserDataController.store"); // Criar dados para usuarios

    Route.get("userdata/cim=:id_cim", "UserDataController.show"); // Ver dados específicos de usuarios
    Route.put("userdata/cim=:id_cim", "UserDataController.update"); // Atualizar dados específicos de usuarios
    Route.put("userdata/picture/cim=:id_cim", "UserDataPictureController.upload"); // Atualizar foto de perfil
}).middleware(['auth']);

Route.get('/', () => {
    return { message: 'Servidor API online' }
})