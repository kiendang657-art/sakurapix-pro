package btl;

import java.awt.AlphaComposite;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.awt.image.ConvolveOp;
import java.awt.image.Kernel;
import java.io.File;
import javax.imageio.ImageIO;

/**
 * Cầu nối Java NetBeans -> Node.js Web Studio (BatchImageCore.jar).
 * Hỗ trợ đầy đủ: Resize, Xoay, Lật, Lọc màu, Độ sáng/Tương phản, Làm mờ, Đóng dấu Watermark.
 */
public class WebBridgeMain {

    private static int clamp(int v) {
        return v < 0 ? 0 : (v > 255 ? 255 : v);
    }

    private static String arg(String[] args, int idx, String fallback) {
        return (idx < args.length && args[idx] != null) ? args[idx] : fallback;
    }

    private static Color parseHexColor(String hex) {
        try {
            if (hex == null || hex.trim().isEmpty()) return Color.WHITE;
            String s = hex.trim();
            if ("BLACK".equalsIgnoreCase(s)) return Color.BLACK;
            if ("WHITE".equalsIgnoreCase(s)) return Color.WHITE;
            if (s.startsWith("#")) s = s.substring(1);
            if (s.length() == 6) {
                return new Color(Integer.parseInt(s, 16));
            }
        } catch (Exception ignored) { }
        return Color.WHITE;
    }

    public static void main(String[] args) {
        try {
            if (args.length < 4) {
                System.err.println("Usage: java -jar BatchImageCore.jar <in> <out> <filter> <width> [bright] [contrast] [blur] [rotate] [flip] [wm] [wmPos] [wmColor] [wmSize] [wmOpacity] [format]");
                System.exit(1);
                return;
            }

            File inputFile = new File(args[0]);
            File outputFile = new File(args[1]);
            String filter = arg(args, 2, "NONE").toUpperCase();
            int targetWidth = Integer.parseInt(arg(args, 3, "0"));
            double brightness = Double.parseDouble(arg(args, 4, "0"));
            double contrast = Double.parseDouble(arg(args, 5, "0"));
            int blurRadius = Integer.parseInt(arg(args, 6, "0"));
            int rotateDeg = Integer.parseInt(arg(args, 7, "0"));
            String flip = arg(args, 8, "none").toLowerCase();
            String watermark = arg(args, 9, "").trim();
            String wmPos = arg(args, 10, "BOTTOM_LEFT").toUpperCase();
            Color wmColor = parseHexColor(arg(args, 11, "#ffffff"));
            int wmSize = Integer.parseInt(arg(args, 12, "28"));
            float wmOpacity = Math.max(0.1f, Math.min(1.0f, Float.parseFloat(arg(args, 13, "0.85"))));
            String format = arg(args, 14, "png").toLowerCase();
            if ("jpeg".equals(format)) format = "jpg";
            if (!"jpg".equals(format)) format = "png";

            BufferedImage src = ImageIO.read(inputFile);
            if (src == null) throw new IllegalArgumentException("Không đọc được ảnh đầu vào: " + inputFile.getAbsolutePath());

            int w = src.getWidth();
            int h = src.getHeight();
            if (targetWidth > 0 && targetWidth != w) {
                h = Math.max(1, (int) Math.round((double) h / w * targetWidth));
                w = targetWidth;
            }

            // Convert to ARGB / RGB + resize with high-quality bicubic interpolation
            int imgType = "jpg".equals(format) ? BufferedImage.TYPE_INT_RGB : BufferedImage.TYPE_INT_ARGB;
            BufferedImage work = new BufferedImage(w, h, imgType);
            Graphics2D g = work.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            if ("jpg".equals(format)) {
                g.setColor(Color.WHITE);
                g.fillRect(0, 0, w, h);
            }
            g.drawImage(src, 0, 0, w, h, null);
            g.dispose();

            // Rotate & Flip
            boolean swapWH = (rotateDeg == 90 || rotateDeg == 270);
            if (rotateDeg != 0 || "horizontal".equals(flip) || "vertical".equals(flip)) {
                int rw = swapWH ? h : w;
                int rh = swapWH ? w : h;
                BufferedImage transformed = new BufferedImage(rw, rh, imgType);
                Graphics2D tg = transformed.createGraphics();
                tg.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                if ("jpg".equals(format)) {
                    tg.setColor(Color.WHITE);
                    tg.fillRect(0, 0, rw, rh);
                }
                AffineTransform at = new AffineTransform();
                at.translate(rw / 2.0, rh / 2.0);
                if (rotateDeg != 0) at.rotate(Math.toRadians(rotateDeg));
                if ("horizontal".equals(flip)) at.scale(-1.0, 1.0);
                else if ("vertical".equals(flip)) at.scale(1.0, -1.0);
                at.translate(-w / 2.0, -h / 2.0);
                tg.drawImage(work, at, null);
                tg.dispose();
                work = transformed;
                w = rw;
                h = rh;
            }

            // Per-pixel color filters + brightness + contrast
            boolean hasColorOp = !"NONE".equals(filter) || Math.abs(brightness) > 0.001 || Math.abs(contrast) > 0.001;
            if (hasColorOp) {
                double cFactor = 1.0 + contrast;
                double bOffset = brightness * 255.0;
                for (int y = 0; y < h; y++) {
                    for (int x = 0; x < w; x++) {
                        int argb = work.getRGB(x, y);
                        int a = (argb >>> 24) & 0xff;
                        int r = (argb >>> 16) & 0xff;
                        int gr = (argb >>> 8) & 0xff;
                        int b = argb & 0xff;

                        r = clamp((int) Math.round((r - 128) * cFactor + 128 + bOffset));
                        gr = clamp((int) Math.round((gr - 128) * cFactor + 128 + bOffset));
                        b = clamp((int) Math.round((b - 128) * cFactor + 128 + bOffset));

                        if ("GRAYSCALE".equals(filter)) {
                            int gray = clamp((int) (r * 0.299 + gr * 0.587 + b * 0.114));
                            r = gr = b = gray;
                        } else if ("NOIR".equals(filter)) {
                            int gray = clamp((int) (r * 0.299 + gr * 0.587 + b * 0.114));
                            gray = clamp((int) Math.round((gray - 128) * 1.45 + 122));
                            r = gr = b = gray;
                        } else if ("SEPIA".equals(filter)) {
                            int nr = clamp((int) (0.393 * r + 0.769 * gr + 0.189 * b));
                            int ng = clamp((int) (0.349 * r + 0.686 * gr + 0.168 * b));
                            int nb = clamp((int) (0.272 * r + 0.534 * gr + 0.131 * b));
                            r = nr; gr = ng; b = nb;
                        } else if ("VINTAGE".equals(filter)) {
                            int nr = clamp((int) (r * 1.08 + 14));
                            int ng = clamp((int) (gr * 1.02 + 4));
                            int nb = clamp((int) (b * 0.90 + 12));
                            r = nr; gr = ng; b = nb;
                        } else if ("COOL".equals(filter)) {
                            int nr = clamp((int) (r * 0.90));
                            int ng = clamp((int) (gr * 1.03));
                            int nb = clamp((int) (b * 1.14 + 10));
                            r = nr; gr = ng; b = nb;
                        } else if ("INVERT".equals(filter)) {
                            r = 255 - r;
                            gr = 255 - gr;
                            b = 255 - b;
                        }

                        work.setRGB(x, y, (a << 24) | (r << 16) | (gr << 8) | b);
                    }
                }
            }

            // Box blur passes
            if (blurRadius > 0) {
                int kSize = Math.min(9, Math.max(3, (blurRadius % 2 == 0) ? blurRadius + 1 : blurRadius));
                float weight = 1.0f / (kSize * kSize);
                float[] data = new float[kSize * kSize];
                for (int i = 0; i < data.length; i++) data[i] = weight;
                ConvolveOp op = new ConvolveOp(new Kernel(kSize, kSize, data), ConvolveOp.EDGE_NO_OP, null);
                work = op.filter(work, null);
            }

            // Text Watermark via Graphics2D
            if (!watermark.isEmpty()) {
                Graphics2D wg = work.createGraphics();
                wg.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
                wg.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
                double scale = Math.max(0.55, w / 900.0);
                int fontPx = Math.max(14, (int) Math.round(wmSize * scale));
                wg.setFont(new Font("SansSerif", Font.BOLD, fontPx));
                FontMetrics fm = wg.getFontMetrics();
                int tw = fm.stringWidth(watermark);
                int th = fm.getAscent();
                int margin = (int) Math.round(24 * scale);

                Color shadowCol = (wmColor.getRed() + wmColor.getGreen() + wmColor.getBlue() < 120)
                        ? new Color(255, 255, 255, 180)
                        : new Color(0, 0, 0, 175);

                if ("TILED".equals(wmPos)) {
                    wg.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, wmOpacity * 0.72f));
                    wg.translate(w / 2.0, h / 2.0);
                    wg.rotate(-Math.PI / 6.0);
                    int diag = (int) Math.hypot(w, h);
                    int stepX = Math.max(180, tw + (int) (90 * scale));
                    int stepY = Math.max(110, fontPx * 4);
                    for (int yy = -diag / 2; yy <= diag / 2; yy += stepY) {
                        for (int xx = -diag / 2; xx <= diag / 2; xx += stepX) {
                            wg.setColor(shadowCol);
                            wg.drawString(watermark, xx - tw / 2 + 2, yy + 2);
                            wg.setColor(wmColor);
                            wg.drawString(watermark, xx - tw / 2, yy);
                        }
                    }
                } else {
                    wg.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, wmOpacity));
                    int tx = margin;
                    int ty = h - margin;
                    if ("BOTTOM_RIGHT".equals(wmPos)) { tx = Math.max(margin, w - tw - margin); ty = h - margin; }
                    else if ("TOP_LEFT".equals(wmPos)) { tx = margin; ty = margin + th; }
                    else if ("TOP_RIGHT".equals(wmPos)) { tx = Math.max(margin, w - tw - margin); ty = margin + th; }
                    else if ("CENTER".equals(wmPos)) { tx = (w - tw) / 2; ty = (h + th) / 2; }

                    wg.setColor(shadowCol);
                    wg.drawString(watermark, tx + 2, ty + 2);
                    wg.setColor(wmColor);
                    wg.drawString(watermark, tx, ty);
                }
                wg.dispose();
            }

            if (outputFile.getParentFile() != null) {
                outputFile.getParentFile().mkdirs();
            }
            ImageIO.write(work, format, outputFile);
            System.out.println("JAVA_OK:" + w + "x" + h);
        } catch (Exception e) {
            e.printStackTrace();
            System.exit(2);
        }
    }
}
