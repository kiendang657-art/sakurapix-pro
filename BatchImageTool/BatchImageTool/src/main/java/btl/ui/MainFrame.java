package btl.ui;

import java.awt.Dimension;
import javax.swing.JFrame;

/** Cửa sổ chính của chương trình. */
public class MainFrame extends JFrame {

    public MainFrame() {
        super("Batch Image Tool — Xử lý & đóng dấu ảnh hàng loạt");
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setIconImage(UiUtil.bieuTuong(64));
        setContentPane(new MainPanel(true));
        setSize(1320, 820);
        setMinimumSize(new Dimension(1100, 700));
        setLocationRelativeTo(null);
    }
}
