package br.com.lrrepresentacoes.connectcrm.testsupport;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Arrays;

/** Imagens fictícias geradas no próprio teste: nenhuma logo real entra no repositório. */
public final class ImagensDeTeste {

    private ImagensDeTeste() {
    }

    // PNG com canal alfa. O pixel (0, 0) fica totalmente transparente; o resto é azul opaco.
    public static byte[] pngTransparente(int largura, int altura) {
        BufferedImage imagem = new BufferedImage(largura, altura, BufferedImage.TYPE_INT_ARGB);
        for (int x = 0; x < largura; x++) {
            for (int y = 0; y < altura; y++) {
                imagem.setRGB(x, y, 0xFF1F2F58);
            }
        }
        imagem.setRGB(0, 0, 0x00000000);
        return escrever(imagem, "png");
    }

    // PNG sem transparência, de uma cor só (comprime muito: poucos bytes, muitos pixels).
    public static byte[] png(int largura, int altura) {
        return corUnica(largura, altura, "png");
    }

    public static byte[] jpeg(int largura, int altura) {
        return corUnica(largura, altura, "jpg");
    }

    // Completa o arquivo com zeros até o tamanho pedido: o cabeçalho da imagem continua válido.
    public static byte[] comTamanho(byte[] imagem, int tamanho) {
        return Arrays.copyOf(imagem, tamanho);
    }

    private static byte[] corUnica(int largura, int altura, String formato) {
        BufferedImage imagem = new BufferedImage(largura, altura, BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < largura; x++) {
            for (int y = 0; y < altura; y++) {
                imagem.setRGB(x, y, 0x8C2F3F);
            }
        }
        return escrever(imagem, formato);
    }

    private static byte[] escrever(BufferedImage imagem, String formato) {
        try {
            ByteArrayOutputStream saida = new ByteArrayOutputStream();
            ImageIO.write(imagem, formato, saida);
            return saida.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
