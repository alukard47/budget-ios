# Додає до Xcode-проєкту: власний плагін, App Group і ціль віджета BudgetWidget.
# Запускається один раз після `npx cap add ios` (уже виконано в репозиторії).
# ruby scripts/add-widget.rb
require 'xcodeproj'

root = File.expand_path('../ios/App', __dir__)
proj = Xcodeproj::Project.open(File.join(root, 'App.xcodeproj'))
app = proj.targets.find { |t| t.name == 'App' }
abort 'Ціль App не знайдено' unless app
abort 'BudgetWidget уже додано' if proj.targets.any? { |t| t.name == 'BudgetWidget' }

# Спільні налаштування: змінюй лише BUNDLE_ID_BASE
proj.build_configurations.each do |c|
  c.build_settings['BUNDLE_ID_BASE'] = 'com.example.budget'
  c.build_settings['APP_GROUP_ID'] = 'group.$(BUNDLE_ID_BASE)'
  c.build_settings['MARKETING_VERSION'] = '1.0'
  c.build_settings['CURRENT_PROJECT_VERSION'] = '1'
end

# Файли програми
grp = proj.main_group['App']
%w[BudgetNativePlugin.swift AppGroup.swift MainViewController.swift].each do |f|
  ref = grp.new_reference(f)
  app.source_build_phase.add_file_reference(ref)
end
grp.new_reference('App.entitlements')
app.build_configurations.each do |c|
  c.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = '$(BUNDLE_ID_BASE)'
  c.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
  c.build_settings['TARGETED_DEVICE_FAMILY'] = '1'
  c.build_settings['MARKETING_VERSION'] = '$(inherited)'
  c.build_settings['CURRENT_PROJECT_VERSION'] = '$(inherited)'
  c.build_settings.delete('MARKETING_VERSION') if c.build_settings['MARKETING_VERSION'] == '$(inherited)'
  c.build_settings.delete('CURRENT_PROJECT_VERSION') if c.build_settings['CURRENT_PROJECT_VERSION'] == '$(inherited)'
end

# Ціль віджета
w = proj.new_target(:app_extension, 'BudgetWidget', :ios, '16.0')
wg = proj.main_group.new_group('BudgetWidget', 'BudgetWidget')
w.source_build_phase.add_file_reference(wg.new_reference('BudgetWidget.swift'))
wg.new_reference('Info.plist')
wg.new_reference('BudgetWidget.entitlements')
%w[WidgetKit SwiftUI].each do |fw|
  ref = proj.frameworks_group.new_file("System/Library/Frameworks/#{fw}.framework", :sdk_root)
  w.frameworks_build_phase.add_file_reference(ref)
end
w.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['PRODUCT_BUNDLE_IDENTIFIER'] = '$(BUNDLE_ID_BASE).widget'
  s['INFOPLIST_FILE'] = 'BudgetWidget/Info.plist'
  s['CODE_SIGN_ENTITLEMENTS'] = 'BudgetWidget/BudgetWidget.entitlements'
  s['CODE_SIGN_STYLE'] = 'Automatic'
  s['SWIFT_VERSION'] = '5.0'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '16.0'
  s['TARGETED_DEVICE_FAMILY'] = '1'
  s['SKIP_INSTALL'] = 'YES'
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['ASSETCATALOG_COMPILER_WIDGET_BACKGROUND_COLOR_NAME'] = ''
end

# Вбудувати віджет у програму
app.add_dependency(w)
embed = app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.dst_subfolder_spec = '13'
bf = embed.add_file_reference(w.product_reference)
bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }

proj.save
puts 'Готово: BudgetWidget додано'
