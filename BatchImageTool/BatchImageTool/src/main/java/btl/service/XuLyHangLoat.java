package btl.service;

import btl.model.BoLocAnh;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.io.StringReader;
import java.io.StringWriter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Properties;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

/**
 * Bộ xử lý ảnh HÀNG LOẠT: đọc tất cả ảnh trong thư mục nguồn, cho từng ảnh đi qua
 * chuỗi bộ lọc (List&lt;BoLocAnh&gt;) rồi ghi vào thư mục đích.
 * Dùng đa luồng (ExecutorService) để tận dụng nhiều nhân CPU.
 */
public class XuLyHangLoat {

    public static final String[] DUOI_ANH = {"jpg", "jpeg", "png", "bmp", "gif"};

    public enum DinhDang {
        GIU_NGUYEN("Giữ nguyên (JPG→JPG, còn lại→PNG)"), JPG("JPG"), PNG("PNG");
        private final String nhan;
        DinhDang(String nhan) { this.nhan = nhan; }
        @Override public String toString() { return nhan; }
    }

    private File thuMucNguon, thuMucDich;
    private final List<BoLocAnh> dsBoLoc = new ArrayList<>();
    private DinhDang dinhDang = DinhDang.GIU_NGUYEN;
    private int chatLuongJpg = 85;

    // ------------------------------------------------------------------ cấu hình
    public void themBoLoc(BoLocAnh b) { dsBoLoc.add(b); }
    public List<BoLocAnh> getDsBoLoc() { return Collections.unmodifiableList(dsBoLoc); }
    public File getThuMucNguon() { return thuMucNguon; }
    public void setThuMucNguon(File f) { this.thuMucNguon = f; }
    public File getThuMucDich() { return thuMucDich; }
    public void setThuMucDich(File f) { this.thuMucDich = f; }
    public DinhDang getDinhDang() { return dinhDang; }
    public void setDinhDang(DinhDang d) { this.dinhDang = d; }
    public int getChatLuongJpg() { return chatLuongJpg; }
    public void setChatLuongJpg(int q) { this.chatLuongJpg = Math.max(10, Math.min(100, q)); }

    /** Kiểm tra cấu hình trước khi chạy. Trả về thông báo lỗi, hoặc null nếu hợp lệ. */
    public String kiemTra() {
        if (thuMucNguon == null || !thuMucNguon.isDirectory()) return "Hãy chọn thư mục ảnh nguồn hợp lệ.";
        if (thuMucDich == null) return "Hãy chọn thư mục lưu ảnh kết quả.";
        if (!coBoLocBat()) return "Hãy bật ít nhất một bộ lọc.";
        for (BoLocAnh b : dsBoLoc) {
            if (b.isBatLen() && b instanceof btl.model.ChenWatermarkLogo
                    && !((btl.model.ChenWatermarkLogo) b).coLogo()) {
                return "Bộ lọc \"Đóng dấu logo\" đang bật nhưng chưa chọn file logo hợp lệ.";
            }
        }
        if (lietKeAnh(thuMucNguon).isEmpty()) return "Thư mục nguồn không có ảnh (jpg, png, bmp, gif).";
        return null;
    }

    public boolean coBoLocBat() {
        for (BoLocAnh b : dsBoLoc) if (b.isBatLen()) return true;
        return false;
    }

    /** Mô tả chuỗi bộ lọc đang bật, ví dụ: "Resize ≤ 1280×1280 → Đen trắng". */
    public String moTaCauHinh() {
        StringBuilder sb = new StringBuilder();
        for (BoLocAnh b : dsBoLoc) {
            if (!b.isBatLen()) continue;
            if (sb.length() > 0) sb.append(" → ");
            sb.append(b.moTa());
        }
        return sb.toString();
    }

    // ------------------------------------------------------------------ preset
    public String xuatCauHinh() {
        Properties p = new Properties();
        for (BoLocAnh b : dsBoLoc) b.luu(p);
        p.setProperty("out.dinhDang", dinhDang.name());
        p.setProperty("out.chatLuong", String.valueOf(chatLuongJpg));
        StringWriter sw = new StringWriter();
        try {
            p.store(sw, null);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return sw.toString();
    }

    public void napCauHinh(String text) {
        Properties p = new Properties();
        try {
            p.load(new StringReader(text));
        } catch (IOException e) {
            throw new IllegalArgumentException(e);
        }
        for (BoLocAnh b : dsBoLoc) b.nap(p);
        try {
            dinhDang = DinhDang.valueOf(p.getProperty("out.dinhDang", dinhDang.name()));
        } catch (IllegalArgumentException ignored) { }
        try {
            setChatLuongJpg(Integer.parseInt(p.getProperty("out.chatLuong", String.valueOf(chatLuongJpg))));
        } catch (NumberFormatException ignored) { }
    }

    // ------------------------------------------------------------------ xử lý
    public static List<File> lietKeAnh(File thuMuc) {
        File[] ds = thuMuc == null ? null : thuMuc.listFiles(f -> f.isFile() && laAnh(f.getName()));
        if (ds == null) return new ArrayList<>();
        Arrays.sort(ds, (a, b) -> a.getName().compareToIgnoreCase(b.getName()));
        return new ArrayList<>(Arrays.asList(ds));
    }

    private static boolean laAnh(String ten) {
        String t = ten.toLowerCase(Locale.ROOT);
        for (String d : DUOI_ANH) if (t.endsWith("." + d)) return true;
        return false;
    }

    /** Cho một ảnh đi qua toàn bộ chuỗi bộ lọc đang bật (dùng cho cả xem trước). */
    public BufferedImage apDungChuoiBoLoc(BufferedImage anh) {
        BufferedImage cur = anh;
        for (BoLocAnh b : dsBoLoc) cur = b.xuLy(cur);
        return cur;
    }

    /** Đọc 1 ảnh và áp dụng bộ lọc nhưng KHÔNG ghi file (xem trước). */
    public BufferedImage xemTruoc(File file) throws IOException {
        BufferedImage in = ImageIO.read(file);
        if (in == null) throw new IOException("Không đọc được ảnh: " + file.getName());
        return apDungChuoiBoLoc(in);
    }

    /** Chạy cả lô ảnh. huy = cờ để người dùng bấm Hủy giữa chừng. */
    public TongKet chay(XuLyListener listener, AtomicBoolean huy) {
        final List<File> dsAnh = lietKeAnh(thuMucNguon);
        final int tong = dsAnh.size();
        final long t0 = System.currentTimeMillis();
        final AtomicInteger daXong = new AtomicInteger();
        final AtomicInteger ok = new AtomicInteger(), loi = new AtomicInteger();
        final Set<String> daDung = Collections.synchronizedSet(new HashSet<>());

        if (!thuMucDich.exists()) thuMucDich.mkdirs();
        if (listener != null) listener.batDau(tong);

        int soLuong = Math.max(1, Math.min(4, Runtime.getRuntime().availableProcessors()));
        ExecutorService pool = Executors.newFixedThreadPool(soLuong);
        List<Future<?>> cacViec = new ArrayList<>();
        for (File f : dsAnh) {
            cacViec.add(pool.submit((Callable<Void>) () -> {
                if (huy != null && huy.get()) return null;
                KetQuaAnh kq = xuLyMotAnh(f, daDung);
                (kq.isThanhCong() ? ok : loi).incrementAndGet();
                int n = daXong.incrementAndGet();
                if (listener != null) listener.xongMotAnh(n, tong, kq);
                return null;
            }));
        }
        for (Future<?> fu : cacViec) {
            try {
                fu.get();
            } catch (Exception ignored) { /* lỗi từng ảnh đã được xử lý trong xuLyMotAnh */ }
        }
        pool.shutdown();

        TongKet tk = new TongKet(daXong.get(), ok.get(), loi.get(), System.currentTimeMillis() - t0,
                huy != null && huy.get());
        if (listener != null) listener.hoanTat(tk);
        return tk;
    }

    private KetQuaAnh xuLyMotAnh(File file, Set<String> daDung) {
        long t = System.nanoTime();
        String ten = file.getName();
        try {
            BufferedImage in = ImageIO.read(file);
            if (in == null) throw new IOException("Định dạng ảnh không được hỗ trợ");
            String kichGoc = in.getWidth() + "×" + in.getHeight();

            BufferedImage out = apDungChuoiBoLoc(in);
            in = null;                       // giải phóng bộ nhớ sớm

            File dich = taoFileDich(file, daDung);
            boolean jpg = dich.getName().toLowerCase(Locale.ROOT).endsWith(".jpg");
            if (jpg) ghiJpg(out, dich, chatLuongJpg);
            else if (!ImageIO.write(out, "png", dich)) throw new IOException("Không ghi được file PNG");

            int ms = (int) ((System.nanoTime() - t) / 1_000_000);
            return new KetQuaAnh(ten, true, dich.getName(), kichGoc, out.getWidth() + "×" + out.getHeight(),
                    file.length(), dich.length(), ms);
        } catch (Throwable e) {      // gồm cả OutOfMemoryError của ảnh quá lớn
            int ms = (int) ((System.nanoTime() - t) / 1_000_000);
            String msg = e instanceof OutOfMemoryError ? "Ảnh quá lớn, thiếu bộ nhớ" : String.valueOf(e.getMessage());
            return new KetQuaAnh(ten, false, msg, "", "", file.length(), 0, ms);
        }
    }

    private File taoFileDich(File nguon, Set<String> daDung) throws IOException {
        String goc = nguon.getName();
        String base = goc.substring(0, goc.lastIndexOf('.'));
        String duoi = goc.substring(goc.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String duoiMoi;
        switch (dinhDang) {
            case JPG: duoiMoi = "jpg"; break;
            case PNG: duoiMoi = "png"; break;
            default: duoiMoi = (duoi.equals("jpg") || duoi.equals("jpeg")) ? "jpg" : "png";
        }
        boolean cungThuMuc = thuMucNguon.getCanonicalPath().equals(thuMucDich.getCanonicalPath());
        if (cungThuMuc) base = base + "_xuly";           // tránh ghi đè ảnh gốc

        String ten = base + "." + duoiMoi;
        int dem = 2;
        while (!daDung.add(ten.toLowerCase(Locale.ROOT))) {   // a.jpg và a.png cùng xuất ra a.jpg -> đổi tên
            ten = base + "_" + dem++ + "." + duoiMoi;
        }
        return new File(thuMucDich, ten);
    }

    private static void ghiJpg(BufferedImage img, File file, int chatLuong) throws IOException {
        BufferedImage rgb = new BufferedImage(img.getWidth(), img.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.setColor(Color.WHITE);                       // JPG không có kênh trong suốt -> nền trắng
        g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
        g.drawImage(img, 0, 0, null);
        g.dispose();

        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpg").next();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(file)) {
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(chatLuong / 100f);
            writer.setOutput(ios);
            writer.write(null, new IIOImage(rgb, null, null), param);
        } finally {
            writer.dispose();
        }
    }
}
