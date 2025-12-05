Feature: Demo Video Generation

  Scenario: Generate visual walkthrough of charts
    Given I visit the GraphWiz application
    When I upload the dataset "data/Sleep_health_and_lifestyle_dataset.csv"
    And I wait for "3000" ms
    When I select "Lollipop Chart" card number "5"
    And I wait for "2500" ms
    When I select "Bar Chart" card number "6"
    And I wait for "2500" ms
    When I select "Scatter Plot" card number "3"
    And I wait for "2500" ms
    When I select "Stacked Bar Chart" card number "1"
    And I wait for "2500" ms
    When I select "Boxplot" card number "3"
    And I wait for "2500" ms
    When I select "Bubble Chart" card number "1"
    And I wait for "3000" ms
    When I select "Violin Plot" card number "2"
    And I wait for "2500" ms
    When I select "Dendrogram" card number "1"
    And I wait for "2500" ms
    When I select "Treemap" card number "1"
    And I wait for "2500" ms
    When I select "Parallel Coordinates" card number "1"
    And I wait for "2500" ms
    When I select "Sunburst" card number "1"
    And I wait for "2500" ms
    When I select "Radar Chart" card number "1"
    And I wait for "2500" ms
    When I select "Histogram" card number "2"
    And I wait for "2500" ms
    When I select "Wordcloud" card number "1"
    And I wait for "2500" ms
    When I select "Pie Chart" card number "1"
    And I wait for "2500" ms
    When I select "Donut Chart" card number "2"
    And I wait for "2500" ms
    When I select "Heatmap" card number "2"
    And I wait for "4000" ms
    When I upload the image "test/test.png" for detection
    And I wait for "7000" ms
    Then the demo should be complete
