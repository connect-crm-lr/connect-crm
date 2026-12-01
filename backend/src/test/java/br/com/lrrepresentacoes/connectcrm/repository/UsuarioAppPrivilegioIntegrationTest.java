package br.com.lrrepresentacoes.connectcrm.repository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integração com o PostgreSQL real: privilégios do usuário da aplicação (issue #96).
 * Cria um role temporário, aplica nele os mesmos GRANT/REVOKE de
 * database/scripts/criar-usuario-app.sql (lidos do próprio arquivo, para o teste acompanhar
 * o script) e conecta com ele por JDBC. O role é removido no @AfterEach, mesmo se o teste falhar.
 */
@SpringBootTest
class UsuarioAppPrivilegioIntegrationTest {

    private static final Path SCRIPT = Path.of("..", "database", "scripts", "criar-usuario-app.sql");

    // Comandos de privilégio do script: começam a linha e vão até o ponto e vírgula.
    private static final Pattern COMANDO_DE_PRIVILEGIO =
            Pattern.compile("(?ms)^(?:GRANT|REVOKE|ALTER DEFAULT PRIVILEGES)\\b[^;]*;");

    private static final String PERMISSAO_NEGADA = "42501"; // SQLState insufficient_privilege

    @Value("${spring.datasource.url}")
    private String url;

    // O dono do banco (usuário do Flyway): é quem cria o role e dá os privilégios.
    @Value("${spring.flyway.user}")
    private String dono;

    @Value("${spring.flyway.password}")
    private String senhaDoDono;

    private final String sufixo = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    private final String role = "teste_app_" + sufixo;
    private final String senhaDoRole = UUID.randomUUID().toString();
    private final String tabela = "teste_privilegio_" + sufixo;
    private final String tag = "IT privilegio " + sufixo;

    @BeforeEach
    void criarRoleComOsPrivilegiosDoScript() throws Exception {
        try (Connection admin = conectarComoDono(); Statement sql = admin.createStatement()) {
            sql.execute("CREATE ROLE " + role + " LOGIN PASSWORD '" + senhaDoRole + "'");
            String banco = consultar(sql, "SELECT current_database()");
            String donoDasMigrations = consultar(sql, "SELECT tableowner FROM pg_tables "
                    + "WHERE schemaname = 'public' AND tablename = 'flyway_schema_history'");
            // Padrão Iterator: o for-each percorre os comandos extraídos do script.
            for (String comando : comandosDoScript()) {
                sql.execute(comando
                        .replace(":\"banco\"", "\"" + banco + "\"")
                        .replace(":\"dono\"", "\"" + donoDasMigrations + "\"")
                        .replace("connectcrm_app", role));
            }
            // Criada depois dos GRANTs, como faria uma migration futura.
            sql.execute("CREATE TABLE " + tabela
                    + " (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, nome VARCHAR(20))");
        }
    }

    @AfterEach
    void removerRoleEDadosDoTeste() throws SQLException {
        try (Connection admin = conectarComoDono(); Statement sql = admin.createStatement()) {
            sql.execute("DROP TABLE IF EXISTS " + tabela);
            sql.execute("DELETE FROM tag WHERE nome LIKE '%" + sufixo + "'");
            if (!consultar(sql, "SELECT count(*) FROM pg_roles WHERE rolname = '" + role + "'").equals("0")) {
                sql.execute("DROP OWNED BY " + role); // retira os privilégios, inclusive os padrão
                sql.execute("DROP ROLE " + role);
            }
        }
    }

    @Test
    void usuarioDaAplicacao_leEGravaDados() throws SQLException {
        try (Connection app = conectarComoApp(); Statement sql = app.createStatement()) {
            assertThat(sql.executeUpdate("INSERT INTO tag (nome) VALUES ('" + tag + "')")).isEqualTo(1);
            assertThat(consultar(sql, "SELECT count(*) FROM tag WHERE nome = '" + tag + "'")).isEqualTo("1");
            assertThat(sql.executeUpdate("UPDATE tag SET nome = 'editada " + sufixo + "' WHERE nome = '" + tag + "'"))
                    .isEqualTo(1);
            assertThat(sql.executeUpdate("DELETE FROM tag WHERE nome = 'editada " + sufixo + "'")).isEqualTo(1);
        }
    }

    @Test
    void tabelaCriadaDepois_recebeOsMesmosPrivilegios() throws SQLException {
        try (Connection app = conectarComoApp(); Statement sql = app.createStatement()) {
            assertThat(sql.executeUpdate("INSERT INTO " + tabela + " (nome) VALUES ('nova')")).isEqualTo(1);
            assertThat(consultar(sql, "SELECT nome FROM " + tabela)).isEqualTo("nova");
            assertThat(consultar(sql, "SELECT nextval(pg_get_serial_sequence('" + tabela + "', 'id'))"))
                    .isNotBlank();
        }
    }

    @Test
    void usuarioDaAplicacao_naoAlteraAEstrutura() throws SQLException {
        try (Connection app = conectarComoApp()) {
            assertRecusado(app, "DROP TABLE " + tabela);
            assertRecusado(app, "DROP TABLE tag CASCADE");
            assertRecusado(app, "CREATE TABLE " + tabela + "_nova (id INTEGER)");
            assertRecusado(app, "ALTER TABLE " + tabela + " ADD COLUMN extra TEXT");
            assertRecusado(app, "TRUNCATE TABLE " + tabela);
        }
    }

    @Test
    void usuarioDaAplicacao_naoAcessaOHistoricoDoFlyway() throws SQLException {
        try (Connection app = conectarComoApp()) {
            assertRecusado(app, "SELECT * FROM flyway_schema_history");
            assertRecusado(app, "DELETE FROM flyway_schema_history");
        }
    }

    // Cada tentativa roda numa transação desfeita: se o privilégio estiver errado, nada é apagado.
    private void assertRecusado(Connection app, String comando) throws SQLException {
        app.setAutoCommit(false);
        try (Statement sql = app.createStatement()) {
            assertThatThrownBy(() -> sql.execute(comando))
                    .as(comando)
                    .isInstanceOfSatisfying(SQLException.class,
                            erro -> assertThat(erro.getSQLState()).isEqualTo(PERMISSAO_NEGADA));
        } finally {
            app.rollback();
        }
    }

    private static List<String> comandosDoScript() throws IOException {
        String semComentarios = Files.readAllLines(SCRIPT, StandardCharsets.UTF_8).stream()
                .filter(linha -> !linha.startsWith("--"))
                .collect(Collectors.joining("\n"));
        List<String> comandos = COMANDO_DE_PRIVILEGIO.matcher(semComentarios).results()
                .map(resultado -> resultado.group())
                .toList();
        // Se o script mudar, este número precisa ser revisto junto com os testes.
        assertThat(comandos).hasSize(8);
        return comandos;
    }

    private Connection conectarComoDono() throws SQLException {
        return DriverManager.getConnection(url, dono, senhaDoDono);
    }

    private Connection conectarComoApp() throws SQLException {
        return DriverManager.getConnection(url, role, senhaDoRole);
    }

    private static String consultar(Statement sql, String consulta) throws SQLException {
        try (ResultSet resultado = sql.executeQuery(consulta)) {
            assertThat(resultado.next()).isTrue();
            return resultado.getString(1);
        }
    }
}
