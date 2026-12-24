function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

function describeEffect(effect) {
    if (!effect) return 'Không có hiệu ứng';

    const triggers = {
        on_attack: 'Khi tấn công',
        on_survive: 'Khi sống sót'
    };
    const results = {
        gain_points: 'Tăng Điểm',
        heal_hp: 'Hồi HP'
    };

    return `${triggers[effect.trigger] || 'Điều kiện không xác định'} → ${
        results[effect.result] || 'Kết quả không xác định'
    } +${Number(effect.value) || 0}`;
}
