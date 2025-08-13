import { Separator } from "../ui/separator";

export default function CustomerTopHeader() {
    return (
        <div className="flex items-center justify-between p-4 bg-gray-100 border-b border-gray-300">
            <a href="/" className="text-lg font-bold">E-commerce</a>
            <div className="flex items-center space-x-4 h-5">
                <a href="/login" className="text-sm">Đăng nhập</a>
                <Separator orientation="vertical" />
                <a href="/register" className="text-sm">Giới thiệu</a>
                <Separator orientation="vertical" />
                <a href="/products" className="text-sm">Hỗ trợ</a>
                <Separator orientation="vertical" />
                <a href="/cart" className="text-sm">Giỏ hàng</a>
                <Separator orientation="vertical" />
                <a href="/swagger" className="text-sm text-blue-600 hover:text-blue-800">API Docs</a>
            </div>

        </div>
    );
}
