package btl;

import btl.ui.MainFrame;
import btl.ui.UiUtil;
import javax.swing.SwingUtilities;

/** Điểm khởi chạy chương trình. */
public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            UiUtil.caiGiaoDien();
            new MainFrame().setVisible(true);
        });
    }
}
